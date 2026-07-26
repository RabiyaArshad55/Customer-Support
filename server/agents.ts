import { GoogleGenAI, Type } from '@google/genai';
import { Category, Ticket, Order } from '../src/types.js';
import { findDuplicateOrders, processRefundInDb, getUserOrders, createTicket } from './db.js';
import { retrieveRelevantDocs } from './rag.js';

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY || '',
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

export interface AgentProcessResult {
  ticket: Ticket;
  category: Category;
  confidence: number;
  agentName: string;
  responseMessage: string;
  orderDetails?: Order;
  refundDetails?: {
    refunded: boolean;
    amount?: number;
    transaction_id?: string;
    message: string;
  };
  executionTrace: string[];
  ragDocs: string[];
}

/**
 * Gemini Router Agent: Classifies query into Order Issue, Billing Issue, or General Inquiry
 */
export async function routerAgent(userQuery: string): Promise<{ category: Category; confidence: number; reasoning: string }> {
  try {
    if (!process.env.GEMINI_API_KEY) {
      // Heuristic fallback if no Gemini key
      const lower = userQuery.toLowerCase();
      if (lower.includes('where is') || lower.includes('order') || lower.includes('food') || lower.includes('status') || lower.includes('transit') || lower.includes('delivered') || lower.includes('delay') || lower.includes('late')) {
        return { category: 'Order Issue', confidence: 0.95, reasoning: 'Detected order tracking key terms' };
      }
      if (lower.includes('twice') || lower.includes('duplicate') || lower.includes('refund') || lower.includes('charge') || lower.includes('bill') || lower.includes('payment') || lower.includes('money back')) {
        return { category: 'Billing Issue', confidence: 0.92, reasoning: 'Detected billing/refund key terms' };
      }
      return { category: 'General Inquiry', confidence: 0.88, reasoning: 'Defaulted to general restaurant inquiry' };
    }

    const response = await ai.models.generateContent({
      model: 'gemini-3.6-flash',
      contents: `You are the Lead Restaurant Support Router for a busy gourmet restaurant.
Analyze the customer's message and classify it into EXACTLY ONE category:
- "Order Issue" (Queries about order status, delivery time, missing items, where is my food)
- "Billing Issue" (Queries about duplicate charges, refunds, receipts, wrong bill amount)
- "General Inquiry" (Queries about menu items, opening hours, location, dietary/gluten-free options, reservations, delivery policy)

Customer Message: "${userQuery}"`,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            category: {
              type: Type.STRING,
              description: 'One of: Order Issue, Billing Issue, General Inquiry',
            },
            confidence: {
              type: Type.NUMBER,
              description: 'Confidence score between 0.0 and 1.0',
            },
            reasoning: {
              type: Type.STRING,
              description: 'Brief 1-sentence justification for classification',
            },
          },
          required: ['category', 'confidence', 'reasoning'],
        },
      },
    });

    const parsed = JSON.parse(response.text || '{}');
    let category: Category = 'General Inquiry';
    if (parsed.category === 'Order Issue' || parsed.category === 'Billing Issue' || parsed.category === 'General Inquiry') {
      category = parsed.category;
    }

    return {
      category,
      confidence: parsed.confidence || 0.9,
      reasoning: parsed.reasoning || 'Classified via Gemini Router',
    };
  } catch (err) {
    console.error('Router Gemini error:', err);
    return {
      category: 'Order Issue',
      confidence: 0.8,
      reasoning: 'Fallback classification rule triggered',
    };
  }
}

/**
 * Order Issue Agent: Checks SQLite Database for Order Status
 */
async function orderIssueAgent(userQuery: string, userId: string, ragTexts: string[], trace: string[]): Promise<{ answer: string; orderDetails?: Order }> {
  trace.push(`[Order Agent] Querying SQLite database for active orders belonging to user '${userId}'...`);
  
  const userOrders = await getUserOrders(userId);
  trace.push(`[Order Agent] Found ${userOrders.length} order(s) on file for user.`);

  if (userOrders.length === 0) {
    trace.push(`[Order Agent] No recent orders located for user ID ${userId}.`);
    return {
      answer: `Hello! We couldn't find any recent orders associated with your account in our database. If you recently placed an order, please verify your email or order reference number.`,
    };
  }

  const latestOrder = userOrders[0];
  trace.push(`[Order Agent] Latest order '${latestOrder.id}' status: '${latestOrder.status}' (${latestOrder.item_name}).`);

  let statusExplanation = '';
  switch (latestOrder.status) {
    case 'In Transit':
      statusExplanation = `Your order ${latestOrder.id} (${latestOrder.item_name}) is currently **In Transit** with our delivery partner! It was dispatched at ${latestOrder.date} and is estimated to arrive in approximately 10-15 minutes.`;
      break;
    case 'Preparing':
      statusExplanation = `Your order ${latestOrder.id} (${latestOrder.item_name}) is being freshly cooked by our kitchen chef! Current status is **Preparing**. Expected dispatch in 12 minutes.`;
      break;
    case 'Pending':
      statusExplanation = `Your order ${latestOrder.id} (${latestOrder.item_name}) has been received and is **Pending** kitchen confirmation.`;
      break;
    case 'Delivered':
      statusExplanation = `Our records show your order ${latestOrder.id} (${latestOrder.item_name}) was successfully **Delivered** at ${latestOrder.date}. We hope you enjoy your meal!`;
      break;
    default:
      statusExplanation = `Your order ${latestOrder.id} (${latestOrder.item_name}) has status: **${latestOrder.status}**.`;
  }

  return {
    answer: statusExplanation,
    orderDetails: latestOrder,
  };
}

/**
 * Billing Issue Agent: Checks for duplicate charges & processes refunds
 */
async function billingIssueAgent(userQuery: string, userId: string, ragTexts: string[], trace: string[]): Promise<{ answer: string; refundDetails: any }> {
  trace.push(`[Billing Agent] Checking SQLite database for duplicate order transactions for user '${userId}'...`);
  
  const duplicates = await findDuplicateOrders(userId);
  trace.push(`[Billing Agent] Query result: Found ${duplicates.length} duplicate order record(s).`);

  if (duplicates.length > 0) {
    const targetOrder = duplicates[0];
    await processRefundInDb(targetOrder.id);
    trace.push(`[Billing Agent] Updated SQLite order '${targetOrder.id}' status to 'Cancelled/Refunded'.`);

    const msg = `We detected a duplicate charge of $${targetOrder.amount.toFixed(2)} for '${targetOrder.item_name}' (Order #${targetOrder.id}) and initiated a full refund.`;
    const fullAnswer = `Hello! ${msg} The refund has been processed back to your original payment method. Reference ID: REF-${targetOrder.id}. Please allow 2-3 business days for the credit to reflect on your statement.`;

    return {
      answer: fullAnswer,
      refundDetails: {
        refunded: true,
        amount: targetOrder.amount,
        transaction_id: targetOrder.id,
        message: msg,
      },
    };
  } else {
    trace.push(`[Billing Agent] No duplicate charges detected in customer order records.`);
    const msg = `No duplicate charge found in your order history.`;
    const fullAnswer = `${msg} All orders for your account appear valid and unique. If you see an unrecognized transaction on your credit card statement, please contact our restaurant manager directly or escalate to human support.`;

    return {
      answer: fullAnswer,
      refundDetails: {
        refunded: false,
        message: msg,
      },
    };
  }
}

/**
 * General Inquiry Agent: Answers Menu, Timings, & Restaurant FAQs using RAG
 */
async function generalInquiryAgent(userQuery: string, userId: string, ragTexts: string[], trace: string[]): Promise<string> {
  trace.push(`[General Agent] Synthesizing clean answer using retrieved document context...`);

  try {
    if (process.env.GEMINI_API_KEY) {
      const response = await ai.models.generateContent({
        model: 'gemini-3.6-flash',
        contents: `You are the friendly, professional AI Customer Support Assistant for the restaurant.
Your job is to answer customer questions directly, clearly, and warmly using ONLY the official restaurant document context provided below.

OFFICIAL RESTAURANT DOCUMENT CONTEXT:
${ragTexts.join('\n\n---\n\n')}

User Query: "${userQuery}"

CRITICAL RESPONSE RULES:
1. Answer using ONLY the dishes, menu items, prices, opening hours, or policies present in the OFFICIAL RESTAURANT DOCUMENT CONTEXT above.
2. Maintain a warm, polite, professional customer service tone.
3. NEVER output internal system labels, bracketed tags (e.g., [Doc:], [OFFICIAL UPLOADED DOCUMENT:]), document titles, file names, or debug codes in your response.
4. NEVER say "As an AI", "In the uploaded document", or "According to my database". Simply answer the customer directly (e.g., "Our menu features...").
5. If the user asks for the menu, list all available dishes, items, and prices from the context clearly and elegantly.
6. If the required information is completely absent from the context, respond politely with: "Please contact restaurant support for further details."`,
      });
      return response.text || 'Please contact restaurant support for more details.';
    }
  } catch (e) {
    console.error('General Agent Gemini error:', e);
  }

  if (ragTexts.length > 0) {
    return ragTexts.join('\n\n');
  }

  return 'Please contact restaurant support for more details.';
}

/**
 * Main Multi-Agent Swarm Handler
 */
export async function processCustomerRequest(userQuery: string, userId = 'usr_john'): Promise<AgentProcessResult> {
  const executionTrace: string[] = [];
  const ticketId = `TCK-2026-${Math.floor(1000 + Math.random() * 9000)}`;
  executionTrace.push(`[System] Received customer request for user '${userId}'. Ticket ID: ${ticketId}`);

  // Step 1: Gemini Router
  executionTrace.push(`[Router Agent] Classifying query intent via Gemini 3.6 Flash...`);
  const routing = await routerAgent(userQuery);
  executionTrace.push(`[Router Agent] Classification: '${routing.category}' (Confidence: ${(routing.confidence * 100).toFixed(0)}%). Reason: ${routing.reasoning}`);

  // Step 2: RAG Vector Retrieval (Retrieve top 8 matching snippets, prioritizing uploaded documents)
  executionTrace.push(`[RAG Module] Querying Vector index for '${routing.category}' context...`);
  const ragResults = await retrieveRelevantDocs(userQuery, routing.category, 8);
  const ragTexts = ragResults.map(r => r.doc.content);
  const ragDocLabels = ragResults.map(r => `Document: ${r.doc.title}`);
  executionTrace.push(`[RAG Module] Retrieved ${ragResults.length} relevant document snippet(s).`);

  let answer = '';
  let refundDetails: any = undefined;
  let orderDetails: Order | undefined = undefined;
  let agentName = '';

  // Step 3: Delegate to specialized Sub-Agent based on router category
  if (routing.category === 'Order Issue') {
    agentName = 'Order Tracker Agent 🛵';
    executionTrace.push(`[System Swarm] Delegating to orderIssueAgent()...`);
    const res = await orderIssueAgent(userQuery, userId, ragTexts, executionTrace);
    answer = res.answer;
    orderDetails = res.orderDetails;
  } else if (routing.category === 'Billing Issue') {
    agentName = 'Billing & Refund Agent 💳';
    executionTrace.push(`[System Swarm] Delegating to billingIssueAgent()...`);
    const res = await billingIssueAgent(userQuery, userId, ragTexts, executionTrace);
    answer = res.answer;
    refundDetails = res.refundDetails;
  } else {
    agentName = 'Restaurant Hospitality Agent 🍽️';
    executionTrace.push(`[System Swarm] Delegating to generalInquiryAgent()...`);
    answer = await generalInquiryAgent(userQuery, userId, ragTexts, executionTrace);
  }

  executionTrace.push(`[System] Response generated successfully. Saving support ticket to SQLite database...`);

  // Save ticket into SQLite database
  const ticket = await createTicket({
    id: ticketId,
    user_id: userId,
    category: routing.category,
    question: userQuery,
    answer,
    status: 'Resolved',
    rag_context: ragTexts,
    execution_trace: executionTrace,
  });

  return {
    ticket,
    category: routing.category,
    confidence: routing.confidence,
    agentName,
    responseMessage: answer,
    orderDetails,
    refundDetails,
    executionTrace,
    ragDocs: ragTexts,
  };
}

