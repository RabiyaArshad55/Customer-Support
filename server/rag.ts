import { GoogleGenAI } from '@google/genai';
import { FAQDocument, Category } from '../src/types.js';

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY || '',
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

export const FAQ_KNOWLEDGE_BASE: FAQDocument[] = [
  {
    id: 'faq_menu_01',
    category: 'General Inquiry',
    title: 'Restaurant Menu & Popular Dishes',
    content: 'Our popular menu items include: Gourmet Truffle Burger ($18.50), Wood-Fired Margherita Pizza ($16.00), Seafood Pasta Linguine ($24.00), Roasted Vegan Buddha Bowl ($15.00), and Molten Dark Chocolate Lava Cake ($9.50).'
  },
  {
    id: 'faq_menu_02',
    category: 'General Inquiry',
    title: 'Dietary & Allergen Information',
    content: 'We offer Gluten-Free pizza crusts and pasta options upon request. Vegetarian and vegan dishes are clearly marked with a leaf symbol. Our kitchen maintains strict allergen isolation for nut allergies.'
  },
  {
    id: 'faq_timing_01',
    category: 'General Inquiry',
    title: 'Operating Hours & Location',
    content: 'The restaurant is located at 452 Culinary Way, Downtown. Kitchen hours: Monday to Sunday 11:00 AM – 10:30 PM. Dine-in, takeout, and doorstep delivery are active during all business hours.'
  },
  {
    id: 'faq_delivery_01',
    category: 'General Inquiry',
    title: 'Delivery Policy & Timeframes',
    content: 'We deliver within a 6-mile radius. Delivery is FREE for orders above $30. Average delivery time is 30 to 45 minutes during peak hours. Real-time GPS order updates are available on the customer dashboard.'
  },
  {
    id: 'faq_order_01',
    category: 'Order Issue',
    title: 'Where Is My Order & Status Protocol',
    content: 'Order statuses include Pending, Preparing, In Transit, and Delivered. If your order shows "In Transit" for over 45 minutes, contact instant AI support or request direct human dispatch intervention.'
  },
  {
    id: 'faq_billing_01',
    category: 'Billing Issue',
    title: 'Duplicate Charges & Refund Guarantee Policy',
    content: 'If you were charged twice or experienced a duplicate checkout charge, our automated ledger check will detect the duplicate entry and issue an immediate full refund to your original payment card.'
  }
];

export function addKnowledgeDocument(title: string, content: string, category: Category = 'General Inquiry'): FAQDocument[] {
  // Strip out any raw PDF syntax or stream artifacts if present
  let cleanContent = content
    .replace(/%PDF-[\s\S]*?(stream|obj|endobj)/gi, ' ')
    .replace(/(ASCII85Decode|FlateDecode|ReportLab|WinAnsiEncoding|Helvetica|Type1|Font|PDF|MediaBox|ProcSet|BaseFont|Encoding|Subtype)/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  if (!cleanContent) {
    cleanContent = content.trim();
  }

  // Split content into clean chunks by double newlines or single newlines
  let paragraphs = cleanContent
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter((p) => p.length > 10);

  if (paragraphs.length <= 1 && cleanContent.includes('\n')) {
    paragraphs = cleanContent
      .split(/\n+/)
      .map((p) => p.trim())
      .filter((p) => p.length > 10);
  }

  const newDocs: FAQDocument[] = [];

  if (paragraphs.length > 1) {
    paragraphs.forEach((p, idx) => {
      const chunkDoc: FAQDocument = {
        id: `faq_upload_${Date.now()}_${idx}`,
        category,
        title: `${title} - Section ${idx + 1}`,
        content: p,
      };
      FAQ_KNOWLEDGE_BASE.unshift(chunkDoc);
      newDocs.push(chunkDoc);
    });
  } else {
    const singleDoc: FAQDocument = {
      id: `faq_upload_${Date.now()}`,
      category,
      title,
      content: cleanContent,
    };
    FAQ_KNOWLEDGE_BASE.unshift(singleDoc);
    newDocs.push(singleDoc);
  }

  return newDocs;
}

// Helper: Cosine Similarity calculation
function cosineSimilarity(vecA: number[], vecB: number[]): number {
  let dotProduct = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < vecA.length; i++) {
    dotProduct += vecA[i] * vecB[i];
    normA += vecA[i] * vecA[i];
    normB += vecB[i] * vecB[i];
  }
  if (normA === 0 || normB === 0) return 0;
  return dotProduct / (Math.sqrt(normA) * Math.sqrt(normB));
}

// Fallback keyword score if embedding API is unreachable
function keywordSimilarity(query: string, docText: string): number {
  const queryWords = query.toLowerCase().replace(/[^a-z0-9 ]/g, '').split(/\s+/).filter(w => w.length > 2);
  const docLower = docText.toLowerCase();
  let matches = 0;
  for (const word of queryWords) {
    if (docLower.includes(word)) matches++;
  }
  return queryWords.length > 0 ? matches / queryWords.length : 0;
}

export async function retrieveRelevantDocs(query: string, categoryFilter?: Category, topK = 8): Promise<{ doc: FAQDocument; score: number }[]> {
  // If user uploaded custom documents, ONLY search through uploaded documents
  const uploadedDocs = FAQ_KNOWLEDGE_BASE.filter(d => d.id.startsWith('faq_upload_'));
  const candidateDocs = uploadedDocs.length > 0 ? uploadedDocs : FAQ_KNOWLEDGE_BASE;

  try {
    if (process.env.GEMINI_API_KEY) {
      // Get query embedding
      const queryEmbRes = await ai.models.embedContent({
        model: 'gemini-embedding-2-preview',
        contents: query,
      });

      const queryVector = (queryEmbRes as any).embedding?.values || (queryEmbRes as any).embeddings?.[0]?.values;

      if (queryVector) {
        const scoredDocs = await Promise.all(
          candidateDocs.map(async (doc) => {
            try {
              const docEmbRes = await ai.models.embedContent({
                model: 'gemini-embedding-2-preview',
                contents: `${doc.title}\n${doc.content}`,
              });
              const docVector = (docEmbRes as any).embedding?.values || (docEmbRes as any).embeddings?.[0]?.values;
              let score = docVector ? cosineSimilarity(queryVector, docVector) : keywordSimilarity(query, `${doc.title} ${doc.content}`);
              if (categoryFilter && doc.category === categoryFilter) {
                score += 0.1;
              }
              return { doc, score };
            } catch {
              let score = keywordSimilarity(query, `${doc.title} ${doc.content}`);
              if (categoryFilter && doc.category === categoryFilter) {
                score += 0.1;
              }
              return { doc, score };
            }
          })
        );

        return scoredDocs
          .sort((a, b) => b.score - a.score)
          .slice(0, topK);
      }
    }
  } catch (e) {
    console.warn('Embedding API unavailable, falling back to keyword matching:', e);
  }

  // Fallback keyword retrieval
  const scoredDocs = candidateDocs.map((doc) => {
    let score = keywordSimilarity(query, `${doc.title} ${doc.content}`);
    if (categoryFilter && doc.category === categoryFilter) {
      score += 0.15;
    }
    return { doc, score };
  });

  return scoredDocs
    .sort((a, b) => b.score - a.score)
    .slice(0, topK);
}
