import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { processCustomerRequest } from './server/agents.js';
import {
  getUsers,
  getAllOrders,
  getUserOrders,
  getAllTickets,
  updateTicketStatus,
  simulateDuplicateCharge,
  resetDatabase,
  findUserByEmail,
  createUser,
} from './server/db.js';
import { FAQ_KNOWLEDGE_BASE, addKnowledgeDocument } from './server/rag.js';

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // API Endpoints

  // Helper for strictly validating real, non-spam email addresses
  const validateRealEmail = (emailStr: string): { valid: boolean; reason?: string } => {
    if (!emailStr || typeof emailStr !== 'string') {
      return { valid: false, reason: 'Email address is required.' };
    }

    const trimmed = emailStr.toLowerCase().trim();
    const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
    if (!emailRegex.test(trimmed)) {
      return { valid: false, reason: 'Please enter a valid email address format (e.g. name@domain.com).' };
    }

    const parts = trimmed.split('@');
    if (parts.length !== 2) {
      return { valid: false, reason: 'Invalid email address structure.' };
    }

    const [username, domain] = parts;

    if (username.length < 2) {
      return { valid: false, reason: 'Email username is too short.' };
    }

    // Block obvious spam or repetitive usernames
    if (/^(.)\1{4,}/.test(username) || /^(asdf+|qwerty+|zxcvb+|123456+|testtest|fakefake|spamspam)$/i.test(username)) {
      return { valid: false, reason: 'Spam or repetitive email usernames are not permitted.' };
    }

    const genericSpamUsernames = ['test', 'fake', 'spam', 'asdf', 'qwerty', 'dummy', 'temp', 'junk', 'noemail', 'notreal'];
    if (genericSpamUsernames.includes(username)) {
      return { valid: false, reason: 'Please enter a genuine personal or work email address.' };
    }

    // Disposable & fake email domain blacklist
    const DISPOSABLE_SPAM_DOMAINS = new Set([
      'mailinator.com', 'tempmail.com', '10minutemail.com', 'dispostable.com',
      'guerrillamail.com', 'yopmail.com', 'trashmail.com', 'sharklasers.com',
      'getairmail.com', 'throwawaymail.com', 'temp-mail.org', 'fakeinbox.com',
      'maildrop.cc', 'nada.ltd', 'getnada.com', 'inboxkitten.com', 'mohmal.com',
      'crazymailing.com', 'tempmail.net', 'tempmail.org', 'burnermail.io',
      'emailondeck.com', 'test.com', 'asdf.com', 'example.com', 'foo.com',
      'bar.com', 'domain.com', 'sample.com', 'spam.com', 'invalid.com',
      'fake.com', 'dummy.com', 'temp.com', 'qwerty.com', 'junk.com',
      'test.org', 'example.org', 'example.net', 'test.net', 'localhost'
    ]);

    if (DISPOSABLE_SPAM_DOMAINS.has(domain)) {
      return { valid: false, reason: 'Temporary, fake, or disposable email addresses are not allowed. Please use a real active email.' };
    }

    const domainParts = domain.split('.');
    const tld = domainParts[domainParts.length - 1];
    const invalidTLDs = ['test', 'invalid', 'example', 'fake', 'temp', 'local', 'localhost'];
    if (invalidTLDs.includes(tld) || tld.length < 2) {
      return { valid: false, reason: 'Please enter an email with a valid top-level domain (e.g. .com, .org, .net).' };
    }

    const sld = domainParts[0];
    if (/^(.)\1{3,}/.test(sld) || /^(asdf+|qwerty+|zxcvb+|123456+)$/i.test(sld)) {
      return { valid: false, reason: 'Domain name appears invalid or spammy. Please use a legitimate email domain.' };
    }

    return { valid: true };
  };

  // 0. AUTHENTICATION ENDPOINTS
  app.post('/api/auth/register', async (req, res) => {
    try {
      const { name, email, password, role = 'customer' } = req.body;
      if (!name || !email || !password) {
        res.status(400).json({ error: 'Name, email, and password are required.' });
        return;
      }

      // Real non-spam email validation
      const emailCheck = validateRealEmail(email);
      if (!emailCheck.valid) {
        res.status(400).json({ error: emailCheck.reason });
        return;
      }

      const user = await createUser(name, email, password, role);
      // Generate a simple token
      const token = `jwt_mock_token_${user.id}_${Date.now()}`;
      res.json({ user, token, message: 'Registration successful!' });
    } catch (error: any) {
      console.error('API /auth/register error:', error);
      res.status(400).json({ error: error.message || 'Registration failed.' });
    }
  });

  app.post('/api/auth/login', async (req, res) => {
    try {
      const { email, password } = req.body;
      if (!email || !password) {
        res.status(400).json({ error: 'Email and password are required.' });
        return;
      }

      // Real non-spam email validation
      const emailCheck = validateRealEmail(email);
      if (!emailCheck.valid) {
        res.status(400).json({ error: emailCheck.reason });
        return;
      }

      const user = await findUserByEmail(email);
      if (!user || user.password !== password) {
        res.status(401).json({ error: 'Invalid email or password.' });
        return;
      }

      const { password: _, ...cleanUser } = user;
      const token = `jwt_mock_token_${cleanUser.id}_${Date.now()}`;
      res.json({ user: cleanUser, token, message: 'Login successful!' });
    } catch (error: any) {
      console.error('API /auth/login error:', error);
      res.status(500).json({ error: error.message || 'Login failed.' });
    }
  });

  // 1. POST /api/chat (Main AI Support Assistant)
  app.post('/api/chat', async (req, res) => {
    try {
      const { message, userId = 'usr_john' } = req.body;
      if (!message || typeof message !== 'string') {
        res.status(400).json({ error: 'Message string is required.' });
        return;
      }

      const result = await processCustomerRequest(message, userId);
      res.json(result);
    } catch (error: any) {
      console.error('API /chat error:', error);
      res.status(500).json({ error: error.message || 'Internal server error processing chat.' });
    }
  });

  // 2. GET /api/orders (All orders for Admin or User orders)
  app.get('/api/orders', async (req, res) => {
    try {
      const { userId } = req.query;
      if (userId && typeof userId === 'string') {
        const orders = await getUserOrders(userId);
        res.json(orders);
        return;
      }
      const orders = await getAllOrders();
      res.json(orders);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // 3. GET /api/tickets (Dashboard Metrics & Support Ticket Records)
  app.get('/api/tickets', async (req, res) => {
    try {
      const tickets = await getAllTickets();
      
      const totalTickets = tickets.length;
      const resolvedCount = tickets.filter(t => t.status === 'Resolved').length;
      const escalatedCount = tickets.filter(t => t.status === 'Escalated').length;

      const categoryCounts: Record<string, { total: number; resolved: number; escalated: number }> = {
        'Order Issue': { total: 0, resolved: 0, escalated: 0 },
        'Billing Issue': { total: 0, resolved: 0, escalated: 0 },
        'General Inquiry': { total: 0, resolved: 0, escalated: 0 },
      };

      tickets.forEach(t => {
        if (!categoryCounts[t.category]) {
          categoryCounts[t.category] = { total: 0, resolved: 0, escalated: 0 };
        }
        categoryCounts[t.category].total += 1;
        if (t.status === 'Resolved') categoryCounts[t.category].resolved += 1;
        if (t.status === 'Escalated') categoryCounts[t.category].escalated += 1;
      });

      const categoryStats = [
        { category: 'Order Issue', count: categoryCounts['Order Issue'].total, resolved: categoryCounts['Order Issue'].resolved, escalated: categoryCounts['Order Issue'].escalated, color: '#3b82f6' },
        { category: 'Billing Issue', count: categoryCounts['Billing Issue'].total, resolved: categoryCounts['Billing Issue'].resolved, escalated: categoryCounts['Billing Issue'].escalated, color: '#f59e0b' },
        { category: 'General Inquiry', count: categoryCounts['General Inquiry'].total, resolved: categoryCounts['General Inquiry'].resolved, escalated: categoryCounts['General Inquiry'].escalated, color: '#10b981' },
      ];

      res.json({
        tickets,
        metrics: {
          totalTickets,
          resolvedCount,
          escalatedCount,
          categoryStats,
        },
      });
    } catch (error: any) {
      console.error('API /tickets error:', error);
      res.status(500).json({ error: error.message });
    }
  });

  // 4. GET /api/database (Live Database Inspector)
  app.get('/api/database', async (req, res) => {
    try {
      const users = await getUsers();
      const orders = await getAllOrders();
      const tickets = await getAllTickets();

      res.json({
        users,
        orders,
        tickets,
      });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // 5. POST /api/database/simulate-duplicate
  app.post('/api/database/simulate-duplicate', async (req, res) => {
    try {
      const { userId = 'usr_john' } = req.body;
      const order = await simulateDuplicateCharge(userId);
      res.json({ success: true, order });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // 6. POST /api/database/reset
  app.post('/api/database/reset', async (req, res) => {
    try {
      await resetDatabase();
      res.json({ success: true, message: 'Database reset to initial seeded state.' });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // 7. POST /api/tickets/:id/escalate
  app.post('/api/tickets/:id/escalate', async (req, res) => {
    try {
      const { id } = req.params;
      await updateTicketStatus(id, 'Escalated');
      res.json({ success: true, message: `Ticket ${id} escalated to restaurant manager.` });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // 8. POST /api/tickets/:id/resolve
  app.post('/api/tickets/:id/resolve', async (req, res) => {
    try {
      const { id } = req.params;
      await updateTicketStatus(id, 'Resolved');
      res.json({ success: true, message: `Ticket ${id} marked as resolved.` });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // 9. GET /api/faq
  app.get('/api/faq', (req, res) => {
    res.json(FAQ_KNOWLEDGE_BASE);
  });

  // 10. POST /api/faq/upload (Admin Upload PDF / Knowledge Text into ChromaDB RAG store)
  app.post('/api/faq/upload', (req, res) => {
    try {
      const { title, content, category = 'General Inquiry' } = req.body;
      if (!title || !content) {
        res.status(400).json({ error: 'Title and content text are required.' });
        return;
      }
      const newDoc = addKnowledgeDocument(title, content, category);
      res.json({ success: true, document: newDoc, message: 'Knowledge document indexed successfully into RAG store!' });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Vite middleware for dev or static server in prod
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
});

