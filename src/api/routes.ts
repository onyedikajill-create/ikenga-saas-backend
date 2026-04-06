import express from 'express';
import { PrismaClient } from '@prisma/client';
import { authenticateTenant } from '../middleware/auth';

const router = express.Router();
const prisma = new PrismaClient();

// Create new tenant
router.post('/tenants', async (req, res) => {
  try {
    const { name, slug, description } = req.body;
    
    const tenant = await prisma.tenant.create({
      data: {
        name,
        slug,
        description,
        owner_id: req.user.id
      }
    });
    
    res.json(tenant);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Get tenant info
router.get('/tenants/:tenant_id', authenticateTenant, async (req, res) => {
  try {
    const tenant = await prisma.tenant.findUnique({
      where: { id: req.params.tenant_id },
      include: {
        users: true,
        social_accounts: true
      }
    });
    
    res.json(tenant);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// List all calendars for tenant
router.get('/tenants/:tenant_id/calendars', authenticateTenant, async (req, res) => {
  try {
    const calendars = await prisma.calendar.findMany({
      where: { tenant_id: req.params.tenant_id },
      include: { batches: true }
    });
    
    res.json(calendars);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Get calendar by week
router.get('/tenants/:tenant_id/calendars/:week', authenticateTenant, async (req, res) => {
  try {
    const calendar = await prisma.calendar.findUnique({
      where: {
        tenant_id_week_number: {
          tenant_id: req.params.tenant_id,
          week_number: parseInt(req.params.week)
        }
      },
      include: { batches: true }
    });
    
    res.json(calendar);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Create content batch for week/day
router.post('/tenants/:tenant_id/calendars/:calendar_id/batches', authenticateTenant, async (req, res) => {
  try {
    const { day, pillar, video_script, captions, hashtags, image_prompts } = req.body;
    
    const batch = await prisma.contentBatch.create({
      data: {
        calendar_id: req.params.calendar_id,
        tenant_id: req.params.tenant_id,
        day,
        pillar,
        video_script,
        captions,
        hashtags,
        image_prompts
      }
    });
    
    res.json(batch);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Get all posts for tenant
router.get('/tenants/:tenant_id/posts', authenticateTenant, async (req, res) => {
  try {
    const posts = await prisma.post.findMany({
      where: { content_batch: { tenant_id: req.params.tenant_id } },
      include: { analytics: true }
    });
    
    res.json(posts);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Get analytics for tenant
router.get('/tenants/:tenant_id/analytics', authenticateTenant, async (req, res) => {
  try {
    const { start_date, end_date } = req.query;
    
    const analytics = await prisma.analytics.findMany({
      where: {
        tenant_id: req.params.tenant_id,
        fetched_at: {
          gte: new Date(start_date as string),
          lte: new Date(end_date as string)
        }
      },
      orderBy: { fetched_at: 'desc' }
    });
    
    // Calculate aggregates
    const totals = analytics.reduce((acc, a) => ({
      reach: acc.reach + a.reach,
      impressions: acc.impressions + a.impressions,
      clicks: acc.clicks + a.clicks,
      dms: acc.dms + a.dms,
      demo_requests: acc.demo_requests + a.demo_requests
    }), {
      reach: 0,
      impressions: 0,
      clicks: 0,
      dms: 0,
      demo_requests: 0
    });
    
    res.json({ analytics, totals });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Schedule post
router.post('/tenants/:tenant_id/posts/schedule', authenticateTenant, async (req, res) => {
  try {
    const { content_batch_id, social_account_id, platforms, scheduled_at } = req.body;
    
    const posts = [];
    
    for (const platform of platforms) {
      const post = await prisma.post.create({
        data: {
          content_batch_id,
          social_account_id,
          platform,
          status: 'scheduled',
          scheduled_at: new Date(scheduled_at)
        }
      });
      
      posts.push(post);
    }
    
    res.json(posts);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

export default router;
