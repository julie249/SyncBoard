import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import mongoose from 'mongoose';
import { connectDB } from './config/db.js';
import { ENV } from './config/env.js';
import { User } from './models/User.js';
import { Workspace } from './models/Workspace.js';
import { Board } from './models/Board.js';
import { List } from './models/List.js';
import { Card } from './models/Card.js';
import { Comment } from './models/Comment.js';
import { Activity } from './models/Activity.js';
import { Notification } from './models/Notification.js';
import { Invitation } from './models/Invitation.js';
import { AuditLog } from './models/AuditLog.js';
import { Announcement } from './models/Announcement.js';
import { AutomationRule } from './models/AutomationRule.js';

const dayOffset = (days) => {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d;
};

const seedData = async () => {
  if (ENV.NODE_ENV === 'production' && !process.argv.includes('--force')) {
    console.error('❌ Seeding is disabled in production mode. Pass --force only if intentional.');
    process.exit(1);
  }

  try {
    await connectDB();
    console.log('🔄 Running idempotent SyncBoard v2.0 Enterprise Seeder...');

    const salt = await bcrypt.genSalt(10);
    const defaultPasswordHash = await bcrypt.hash('Password123!', salt);

    // 1. Seed 18 Active Demo Users (1 SUPER_ADMIN + 17 MEMBER) + 1 Suspended Demo Account for Admin Metrics
    const userSpecs = [
      {
        name: 'Aarav Mehta',
        email: 'superadmin@syncboard.dev',
        username: 'aarav_superadmin',
        title: 'Platform Super Administrator',
        bio: 'Overseeing platform health, security governance, and multi-workspace operations.',
        location: 'Bengaluru, India',
        systemRole: 'SUPER_ADMIN',
        status: 'active'
      },
      {
        name: 'Sarah Connor',
        email: 'admin@syncboard.dev',
        username: 'sarah_connor',
        title: 'VP of Engineering',
        bio: 'Leading cross-functional product engineering squads and release velocity.',
        location: 'San Francisco, CA',
        systemRole: 'MEMBER',
        status: 'active'
      },
      {
        name: 'Alex Rivera',
        email: 'alex@syncboard.dev',
        username: 'alex_rivera',
        title: 'Senior Frontend Engineer',
        bio: 'React, TypeScript, and design systems enthusiast building fluid collaboration UIs.',
        location: 'Austin, TX',
        systemRole: 'MEMBER',
        status: 'active'
      },
      {
        name: 'Sara Patel',
        email: 'sara@syncboard.dev',
        username: 'sara_patel',
        title: 'Lead Product Designer',
        bio: 'Crafting accessible, human-centered SaaS interfaces and interactive prototypes.',
        location: 'New York, NY',
        systemRole: 'MEMBER',
        status: 'active'
      },
      {
        name: 'Marcus Vance',
        email: 'marcus@syncboard.dev',
        username: 'marcus_vance',
        title: 'Principal Backend Architect',
        bio: 'Distributed systems, Node.js performance tuning, and MongoDB schema design.',
        location: 'Seattle, WA',
        systemRole: 'MEMBER',
        status: 'active'
      },
      {
        name: 'Elena Rostova',
        email: 'elena@syncboard.dev',
        username: 'elena_rostova',
        title: 'QA & Automation Lead',
        bio: 'End-to-end test reliability, regression suites, and release quality gates.',
        location: 'Toronto, Canada',
        systemRole: 'MEMBER',
        status: 'active'
      },
      {
        name: 'David Kim',
        email: 'david@syncboard.dev',
        username: 'david_kim',
        title: 'Mobile Engineer (iOS & Android)',
        bio: 'Building offline-first mobile experiences with React Native and native modules.',
        location: 'Los Angeles, CA',
        systemRole: 'MEMBER',
        status: 'active'
      },
      {
        name: 'Priya Nair',
        email: 'priya@syncboard.dev',
        username: 'priya_nair',
        title: 'Senior Product Manager',
        bio: 'Driving roadmap strategy, sprint prioritization, and customer discovery.',
        location: 'Mumbai, India',
        systemRole: 'MEMBER',
        status: 'active'
      },
      {
        name: "Liam O'Connor",
        email: 'liam@syncboard.dev',
        username: 'liam_oconnor',
        title: 'DevOps & SRE Engineer',
        bio: 'CI/CD pipelines, container orchestration, observability, and zero-downtime deploys.',
        location: 'Dublin, Ireland',
        systemRole: 'MEMBER',
        status: 'active'
      },
      {
        name: 'Chloe Laurent',
        email: 'chloe@syncboard.dev',
        username: 'chloe_laurent',
        title: 'Head of Growth Marketing',
        bio: 'Scaling B2B SaaS acquisition funnels, product launches, and lifecycle campaigns.',
        location: 'Paris, France',
        systemRole: 'MEMBER',
        status: 'active'
      },
      {
        name: 'Noah Brooks',
        email: 'noah@syncboard.dev',
        username: 'noah_brooks',
        title: 'Content & SEO Strategist',
        bio: 'Technical storytelling, developer advocacy, and organic search growth.',
        location: 'Chicago, IL',
        systemRole: 'MEMBER',
        status: 'active'
      },
      {
        name: 'Maya Lin',
        email: 'maya@syncboard.dev',
        username: 'maya_lin',
        title: 'Performance Marketing Specialist',
        bio: 'Paid acquisition, attribution modeling, and conversion rate optimization.',
        location: 'Singapore',
        systemRole: 'MEMBER',
        status: 'active'
      },
      {
        name: 'Ethan Wright',
        email: 'ethan@syncboard.dev',
        username: 'ethan_wright',
        title: 'Brand & Motion Designer',
        bio: 'Visual identity, micro-interactions, and product launch assets.',
        location: 'London, UK',
        systemRole: 'MEMBER',
        status: 'active'
      },
      {
        name: 'Sophia Rossi',
        email: 'sophia@syncboard.dev',
        username: 'sophia_rossi',
        title: 'UX Researcher',
        bio: 'Usability testing, customer interviews, and behavioral insights.',
        location: 'Milan, Italy',
        systemRole: 'MEMBER',
        status: 'active'
      },
      {
        name: 'Omar Farooq',
        email: 'omar@syncboard.dev',
        username: 'omar_farooq',
        title: 'Director of People & Operations',
        bio: 'Building inclusive engineering culture, onboarding programs, and HR operations.',
        location: 'Dubai, UAE',
        systemRole: 'MEMBER',
        status: 'active'
      },
      {
        name: 'Hannah Abbott',
        email: 'hannah@syncboard.dev',
        username: 'hannah_abbott',
        title: 'Talent Acquisition Partner',
        bio: 'Recruiting top engineering, design, and product talent globally.',
        location: 'Boston, MA',
        systemRole: 'MEMBER',
        status: 'active'
      },
      {
        name: 'Lucas Silva',
        email: 'lucas@syncboard.dev',
        username: 'lucas_silva',
        title: 'Full-Stack Software Engineer',
        bio: 'Shipping end-to-end features across React, Express, and real-time WebSockets.',
        location: 'Sao Paulo, Brazil',
        systemRole: 'MEMBER',
        status: 'active'
      },
      {
        name: 'Zoe Chen',
        email: 'zoe@syncboard.dev',
        username: 'zoe_chen',
        title: 'Data & Analytics Engineer',
        bio: 'Product telemetry, executive dashboards, and funnel analytics.',
        location: 'Vancouver, Canada',
        systemRole: 'MEMBER',
        status: 'active'
      },
      {
        name: 'Victor Kane',
        email: 'suspended.demo@syncboard.dev',
        username: 'victor_kane',
        title: 'Former Contractor',
        bio: 'Suspended demo account for testing platform moderation.',
        location: 'Remote',
        systemRole: 'MEMBER',
        status: 'suspended',
        suspendedReason: 'Contract ended - demo suspended account'
      }
    ];

    const usersByEmail = {};
    for (const spec of userSpecs) {
      let user = await User.findOne({ email: spec.email });
      if (!user) {
        user = await User.create({
          ...spec,
          passwordHash: defaultPasswordHash,
          suspendedAt: spec.status === 'suspended' ? dayOffset(-5) : null
        });
      }
      usersByEmail[spec.email] = user;
    }
    console.log(`✅ Verified ${Object.keys(usersByEmail).length} demo users (idempotent)`);

    const u = (email) => usersByEmail[email];

    // 2. Seed 4 Realistic Workspaces with distinct WORKSPACE_ADMIN and MEMBER roles
    const workspaceSpecs = [
      {
        name: 'TechNova – Product Development',
        description: 'Core engineering, mobile, QA, and product roadmap execution.',
        owner: u('admin@syncboard.dev')._id,
        members: [
          { user: u('admin@syncboard.dev')._id, role: 'admin' },
          { user: u('priya@syncboard.dev')._id, role: 'admin' },
          { user: u('marcus@syncboard.dev')._id, role: 'admin' },
          { user: u('alex@syncboard.dev')._id, role: 'member' },
          { user: u('elena@syncboard.dev')._id, role: 'member' },
          { user: u('david@syncboard.dev')._id, role: 'member' },
          { user: u('liam@syncboard.dev')._id, role: 'member' },
          { user: u('lucas@syncboard.dev')._id, role: 'member' },
          { user: u('sara@syncboard.dev')._id, role: 'member' },
          { user: u('zoe@syncboard.dev')._id, role: 'member' }
        ]
      },
      {
        name: 'Marketing & Growth',
        description: 'Demand generation, product launches, content calendar, and campaign analytics.',
        owner: u('chloe@syncboard.dev')._id,
        members: [
          { user: u('chloe@syncboard.dev')._id, role: 'admin' },
          { user: u('priya@syncboard.dev')._id, role: 'admin' },
          { user: u('noah@syncboard.dev')._id, role: 'member' },
          { user: u('maya@syncboard.dev')._id, role: 'member' },
          { user: u('ethan@syncboard.dev')._id, role: 'member' },
          { user: u('zoe@syncboard.dev')._id, role: 'member' },
          { user: u('alex@syncboard.dev')._id, role: 'member' }
        ]
      },
      {
        name: 'Design Studio',
        description: 'UI/UX design system, interactive prototypes, and usability reviews.',
        owner: u('sara@syncboard.dev')._id,
        members: [
          { user: u('sara@syncboard.dev')._id, role: 'admin' },
          { user: u('ethan@syncboard.dev')._id, role: 'admin' },
          { user: u('sophia@syncboard.dev')._id, role: 'member' },
          { user: u('alex@syncboard.dev')._id, role: 'member' },
          { user: u('chloe@syncboard.dev')._id, role: 'member' },
          { user: u('admin@syncboard.dev')._id, role: 'member' }
        ]
      },
      {
        name: 'Operations & HR',
        description: 'Employee onboarding, recruitment pipelines, and internal documentation.',
        owner: u('omar@syncboard.dev')._id,
        members: [
          { user: u('omar@syncboard.dev')._id, role: 'admin' },
          { user: u('hannah@syncboard.dev')._id, role: 'admin' },
          { user: u('admin@syncboard.dev')._id, role: 'member' },
          { user: u('chloe@syncboard.dev')._id, role: 'member' },
          { user: u('priya@syncboard.dev')._id, role: 'member' },
          { user: u('marcus@syncboard.dev')._id, role: 'member' }
        ]
      }
    ];

    const workspacesByName = {};
    for (const wsSpec of workspaceSpecs) {
      let ws = await Workspace.findOne({ name: wsSpec.name });
      if (!ws) {
        ws = await Workspace.create(wsSpec);
      }
      workspacesByName[wsSpec.name] = ws;
    }
    console.log(`✅ Verified ${Object.keys(workspacesByName).length} workspaces`);

    // 3. Seed Boards, Lists (Todo, In Progress, Review, Done), and 8-9 Tasks per Board
    const boardSpecs = [
      {
        workspace: 'TechNova – Product Development',
        name: 'Website Redesign',
        description: 'Modernizing marketing site, pricing calculator, and interactive product tour.',
        background: '#4F46E5',
        createdBy: 'admin@syncboard.dev',
        tasks: [
          { title: 'Implement hero section & interactive product preview', status: 'Done', priority: 'High', assignees: ['alex@syncboard.dev'], creator: 'admin@syncboard.dev', startOffset: -12, dueOffset: -3, est: 8, logged: 7.5, label: { name: 'Frontend', color: '#6366F1' } },
          { title: 'Optimize Lighthouse core web vitals & LCP images', status: 'Review', priority: 'High', assignees: ['alex@syncboard.dev', 'liam@syncboard.dev'], creator: 'priya@syncboard.dev', startOffset: -6, dueOffset: 2, est: 6, logged: 5, label: { name: 'Performance', color: '#10B981' } },
          { title: 'Build dynamic enterprise pricing tier calculator', status: 'In Progress', priority: 'Urgent', assignees: ['lucas@syncboard.dev'], creator: 'priya@syncboard.dev', startOffset: -4, dueOffset: 3, est: 10, logged: 4, label: { name: 'Feature', color: '#8B5CF6' } },
          { title: 'Migrate blog & changelog templates to MDX', status: 'In Progress', priority: 'Medium', assignees: ['alex@syncboard.dev'], creator: 'admin@syncboard.dev', startOffset: -2, dueOffset: 5, est: 5, logged: 2, label: { name: 'CMS', color: '#0EA5E9' } },
          { title: 'Fix mobile navigation drawer z-index overlap', status: 'Done', priority: 'Medium', assignees: ['sara@syncboard.dev'], creator: 'elena@syncboard.dev', startOffset: -9, dueOffset: -5, est: 2, logged: 2, label: { name: 'Bug', color: '#EF4444' } },
          { title: 'Integrate HubSpot demo request webhook', status: 'Review', priority: 'High', assignees: ['marcus@syncboard.dev'], creator: 'priya@syncboard.dev', startOffset: -5, dueOffset: -1, est: 4, logged: 4.5, label: { name: 'Backend', color: '#F59E0B' } },
          { title: 'Add dark mode contrast audit across landing pages', status: 'Todo', priority: 'Low', assignees: ['sara@syncboard.dev'], creator: 'sara@syncboard.dev', startOffset: 1, dueOffset: 7, est: 3, logged: 0, label: { name: 'Accessibility', color: '#EC4899' } },
          { title: 'Configure Cloudflare CDN caching headers', status: 'Todo', priority: 'Medium', assignees: ['liam@syncboard.dev'], creator: 'marcus@syncboard.dev', startOffset: 2, dueOffset: 9, est: 4, logged: 0, label: { name: 'DevOps', color: '#0EA5E9' } }
        ]
      },
      {
        workspace: 'TechNova – Product Development',
        name: 'Mobile App Development',
        description: 'iOS & Android companion app with push notifications and offline sync.',
        background: '#0EA5E9',
        createdBy: 'priya@syncboard.dev',
        tasks: [
          { title: 'Set up React Native navigation & biometric login', status: 'Done', priority: 'Urgent', assignees: ['david@syncboard.dev'], creator: 'admin@syncboard.dev', startOffset: -14, dueOffset: -6, est: 12, logged: 11, label: { name: 'Auth', color: '#6366F1' } },
          { title: 'Implement offline SQLite task cache & conflict sync', status: 'In Progress', priority: 'Urgent', assignees: ['david@syncboard.dev', 'marcus@syncboard.dev'], creator: 'priya@syncboard.dev', startOffset: -5, dueOffset: 4, est: 16, logged: 9, label: { name: 'Offline Sync', color: '#8B5CF6' } },
          { title: 'Integrate Firebase Cloud Messaging push alerts', status: 'Review', priority: 'High', assignees: ['david@syncboard.dev'], creator: 'admin@syncboard.dev', startOffset: -7, dueOffset: 1, est: 8, logged: 7, label: { name: 'Notifications', color: '#F59E0B' } },
          { title: 'Build swipeable Kanban card gesture handler', status: 'In Progress', priority: 'High', assignees: ['lucas@syncboard.dev'], creator: 'sara@syncboard.dev', startOffset: -3, dueOffset: 6, est: 10, logged: 3.5, label: { name: 'Mobile UI', color: '#EC4899' } },
          { title: 'Run TestFlight beta build #14 regression suite', status: 'Todo', priority: 'High', assignees: ['elena@syncboard.dev'], creator: 'priya@syncboard.dev', startOffset: 1, dueOffset: 8, est: 6, logged: 0, label: { name: 'QA', color: '#10B981' } },
          { title: 'Optimize Android cold-start bundle size', status: 'Todo', priority: 'Medium', assignees: ['david@syncboard.dev'], creator: 'liam@syncboard.dev', startOffset: 3, dueOffset: 12, est: 5, logged: 0, label: { name: 'Performance', color: '#10B981' } },
          { title: 'Add deep linking for task notification taps', status: 'Done', priority: 'Medium', assignees: ['lucas@syncboard.dev'], creator: 'david@syncboard.dev', startOffset: -10, dueOffset: -4, est: 4, logged: 4, label: { name: 'Routing', color: '#0EA5E9' } },
          { title: 'App Store & Play Store screenshot assets', status: 'Todo', priority: 'Low', assignees: ['sara@syncboard.dev'], creator: 'priya@syncboard.dev', startOffset: 4, dueOffset: 14, est: 4, logged: 0, label: { name: 'Design', color: '#EC4899' } }
        ]
      },
      {
        workspace: 'TechNova – Product Development',
        name: 'Bug Tracking',
        description: 'Production issue triage, customer-reported defects, and hotfix verification.',
        background: '#EF4444',
        createdBy: 'elena@syncboard.dev',
        tasks: [
          { title: 'Fix WebSocket reconnect loop after JWT expiration', status: 'Done', priority: 'Urgent', assignees: ['marcus@syncboard.dev'], creator: 'elena@syncboard.dev', startOffset: -8, dueOffset: -3, est: 4, logged: 4.5, label: { name: 'Socket.IO', color: '#EF4444' } },
          { title: 'Resolve CSV export encoding issue for UTF-8 emojis', status: 'Review', priority: 'Medium', assignees: ['zoe@syncboard.dev'], creator: 'elena@syncboard.dev', startOffset: -3, dueOffset: 1, est: 3, logged: 2.5, label: { name: 'Analytics', color: '#F59E0B' } },
          { title: 'Patch Safari date-picker timezone offset in Calendar', status: 'In Progress', priority: 'High', assignees: ['alex@syncboard.dev'], creator: 'elena@syncboard.dev', startOffset: -2, dueOffset: -1, est: 4, logged: 3, label: { name: 'Browser Bug', color: '#EF4444' } },
          { title: 'Prevent duplicate board creation on double-click', status: 'Done', priority: 'High', assignees: ['lucas@syncboard.dev'], creator: 'admin@syncboard.dev', startOffset: -6, dueOffset: -2, est: 2, logged: 2, label: { name: 'Frontend', color: '#6366F1' } },
          { title: 'Fix memory leak in Socket.IO room cleanup on logout', status: 'In Progress', priority: 'Urgent', assignees: ['marcus@syncboard.dev', 'liam@syncboard.dev'], creator: 'admin@syncboard.dev', startOffset: -4, dueOffset: 2, est: 6, logged: 3, label: { name: 'Backend', color: '#EF4444' } },
          { title: 'Audit rate-limiter IP forwarding behind Render proxy', status: 'Todo', priority: 'High', assignees: ['liam@syncboard.dev'], creator: 'marcus@syncboard.dev', startOffset: 0, dueOffset: 4, est: 3, logged: 0, label: { name: 'Security', color: '#F59E0B' } },
          { title: 'Fix truncated long task titles on Kanban mobile view', status: 'Todo', priority: 'Low', assignees: ['alex@syncboard.dev'], creator: 'elena@syncboard.dev', startOffset: 2, dueOffset: 10, est: 2, logged: 0, label: { name: 'UI Polish', color: '#0EA5E9' } },
          { title: 'Verify password reset email token expiry edge case', status: 'Review', priority: 'Medium', assignees: ['elena@syncboard.dev'], creator: 'marcus@syncboard.dev', startOffset: -5, dueOffset: 2, est: 3, logged: 3, label: { name: 'Auth', color: '#6366F1' } }
        ]
      },
      {
        workspace: 'Marketing & Growth',
        name: 'Q4 Growth Campaigns',
        description: 'Product Hunt launch, paid search experiments, and webinar funnel.',
        background: '#10B981',
        createdBy: 'chloe@syncboard.dev',
        tasks: [
          { title: 'Finalize Product Hunt v2.0 launch checklist & maker video', status: 'In Progress', priority: 'Urgent', assignees: ['chloe@syncboard.dev', 'ethan@syncboard.dev'], creator: 'chloe@syncboard.dev', startOffset: -5, dueOffset: 3, est: 10, logged: 6, label: { name: 'Launch', color: '#10B981' } },
          { title: 'Launch LinkedIn ABM campaign targeting Engineering VPs', status: 'Done', priority: 'High', assignees: ['maya@syncboard.dev'], creator: 'chloe@syncboard.dev', startOffset: -11, dueOffset: -4, est: 6, logged: 6, label: { name: 'Paid Ads', color: '#6366F1' } },
          { title: 'Build UTM attribution dashboard in Mixpanel', status: 'Review', priority: 'High', assignees: ['zoe@syncboard.dev'], creator: 'chloe@syncboard.dev', startOffset: -4, dueOffset: 1, est: 5, logged: 4, label: { name: 'Analytics', color: '#0EA5E9' } },
          { title: 'A/B test free-trial onboarding email sequence', status: 'In Progress', priority: 'Medium', assignees: ['noah@syncboard.dev'], creator: 'priya@syncboard.dev', startOffset: -3, dueOffset: 5, est: 4, logged: 2, label: { name: 'Lifecycle', color: '#F59E0B' } },
          { title: 'Coordinate customer case study interview with Acme Corp', status: 'Todo', priority: 'Medium', assignees: ['chloe@syncboard.dev'], creator: 'priya@syncboard.dev', startOffset: 1, dueOffset: 8, est: 3, logged: 0, label: { name: 'Case Study', color: '#8B5CF6' } },
          { title: 'Optimize Google Ads negative keyword exclusions', status: 'Done', priority: 'Low', assignees: ['maya@syncboard.dev'], creator: 'maya@syncboard.dev', startOffset: -7, dueOffset: -2, est: 2, logged: 2, label: { name: 'SEM', color: '#10B981' } },
          { title: 'Prepare Q4 executive ROI & CAC payback deck', status: 'Todo', priority: 'High', assignees: ['zoe@syncboard.dev', 'chloe@syncboard.dev'], creator: 'chloe@syncboard.dev', startOffset: 2, dueOffset: 11, est: 6, logged: 0, label: { name: 'Reporting', color: '#6366F1' } },
          { title: 'Partner co-marketing webinar landing page', status: 'Review', priority: 'Medium', assignees: ['alex@syncboard.dev', 'noah@syncboard.dev'], creator: 'chloe@syncboard.dev', startOffset: -6, dueOffset: -1, est: 5, logged: 5, label: { name: 'Webinar', color: '#EC4899' } }
        ]
      },
      {
        workspace: 'Marketing & Growth',
        name: 'Content & Social Calendar',
        description: 'Editorial pipeline, technical blog posts, and social media scheduling.',
        background: '#F59E0B',
        createdBy: 'noah@syncboard.dev',
        tasks: [
          { title: 'Publish "Scaling Real-Time Kanban with Socket.IO" blog', status: 'Done', priority: 'High', assignees: ['noah@syncboard.dev'], creator: 'chloe@syncboard.dev', startOffset: -10, dueOffset: -3, est: 6, logged: 5.5, label: { name: 'Blog', color: '#F59E0B' } },
          { title: 'Design 5 social carousel graphics for AI Assistant launch', status: 'In Progress', priority: 'High', assignees: ['ethan@syncboard.dev'], creator: 'chloe@syncboard.dev', startOffset: -2, dueOffset: 4, est: 5, logged: 2.5, label: { name: 'Social', color: '#EC4899' } },
          { title: 'Audit top 20 organic search landing pages for Q4', status: 'Review', priority: 'Medium', assignees: ['noah@syncboard.dev', 'zoe@syncboard.dev'], creator: 'noah@syncboard.dev', startOffset: -5, dueOffset: 2, est: 4, logged: 4, label: { name: 'SEO', color: '#10B981' } },
          { title: 'Draft monthly product newsletter for 12k subscribers', status: 'Todo', priority: 'High', assignees: ['noah@syncboard.dev'], creator: 'chloe@syncboard.dev', startOffset: 0, dueOffset: 6, est: 4, logged: 0, label: { name: 'Newsletter', color: '#6366F1' } },
          { title: 'Create short-form LinkedIn clips from engineering AMA', status: 'In Progress', priority: 'Medium', assignees: ['ethan@syncboard.dev'], creator: 'noah@syncboard.dev', startOffset: -3, dueOffset: 7, est: 4, logged: 1.5, label: { name: 'Video', color: '#8B5CF6' } },
          { title: 'Update G2 & Capterra product screenshots', status: 'Done', priority: 'Low', assignees: ['maya@syncboard.dev'], creator: 'chloe@syncboard.dev', startOffset: -8, dueOffset: -4, est: 2, logged: 2, label: { name: 'Brand', color: '#0EA5E9' } },
          { title: 'Plan December developer community hackathon promo', status: 'Todo', priority: 'Low', assignees: ['noah@syncboard.dev'], creator: 'priya@syncboard.dev', startOffset: 4, dueOffset: 15, est: 3, logged: 0, label: { name: 'Community', color: '#10B981' } },
          { title: 'Write comparison guide: SyncBoard vs Legacy PM Tools', status: 'Todo', priority: 'Medium', assignees: ['noah@syncboard.dev'], creator: 'chloe@syncboard.dev', startOffset: 2, dueOffset: 9, est: 6, logged: 0, label: { name: 'SEO', color: '#F59E0B' } }
        ]
      },
      {
        workspace: 'Design Studio',
        name: 'Design System v2',
        description: 'Figma tokens, dark-mode color palette, and reusable React component specs.',
        background: '#EC4899',
        createdBy: 'sara@syncboard.dev',
        tasks: [
          { title: 'Define semantic dark-mode surface & border tokens', status: 'Done', priority: 'Urgent', assignees: ['sara@syncboard.dev'], creator: 'sara@syncboard.dev', startOffset: -12, dueOffset: -5, est: 6, logged: 6, label: { name: 'Tokens', color: '#EC4899' } },
          { title: 'Design Timeline/Gantt bar states & hover tooltips', status: 'Done', priority: 'High', assignees: ['sara@syncboard.dev', 'ethan@syncboard.dev'], creator: 'sara@syncboard.dev', startOffset: -8, dueOffset: -2, est: 5, logged: 5, label: { name: 'Components', color: '#6366F1' } },
          { title: 'Create Super Admin dark-slate console UI kit', status: 'Review', priority: 'High', assignees: ['ethan@syncboard.dev'], creator: 'sara@syncboard.dev', startOffset: -4, dueOffset: 1, est: 8, logged: 7, label: { name: 'Admin UI', color: '#8B5CF6' } },
          { title: 'Standardize empty state illustrations across 8 pages', status: 'In Progress', priority: 'Medium', assignees: ['ethan@syncboard.dev'], creator: 'sara@syncboard.dev', startOffset: -2, dueOffset: 5, est: 6, logged: 3, label: { name: 'Illustration', color: '#F59E0B' } },
          { title: 'Sync Figma variable tokens with Tailwind config', status: 'In Progress', priority: 'High', assignees: ['alex@syncboard.dev', 'sara@syncboard.dev'], creator: 'admin@syncboard.dev', startOffset: -3, dueOffset: 4, est: 4, logged: 2, label: { name: 'Handoff', color: '#10B981' } },
          { title: 'Design Command Palette (Cmd+K) keyboard states', status: 'Done', priority: 'Medium', assignees: ['sara@syncboard.dev'], creator: 'alex@syncboard.dev', startOffset: -6, dueOffset: -1, est: 3, logged: 3, label: { name: 'UX', color: '#0EA5E9' } },
          { title: 'WCAG AA contrast verification for status badges', status: 'Todo', priority: 'High', assignees: ['sophia@syncboard.dev'], creator: 'sara@syncboard.dev', startOffset: 1, dueOffset: 7, est: 3, logged: 0, label: { name: 'A11y', color: '#10B981' } },
          { title: 'Document icon usage & spacing guidelines in Storybook', status: 'Todo', priority: 'Low', assignees: ['alex@syncboard.dev'], creator: 'ethan@syncboard.dev', startOffset: 3, dueOffset: 11, est: 4, logged: 0, label: { name: 'Docs', color: '#6366F1' } }
        ]
      },
      {
        workspace: 'Design Studio',
        name: 'UX Research & Prototypes',
        description: 'User interviews, usability benchmarks, and interactive Figma prototypes.',
        background: '#8B5CF6',
        createdBy: 'sophia@syncboard.dev',
        tasks: [
          { title: 'Conduct 8 usability sessions on Workflow Automation builder', status: 'Done', priority: 'High', assignees: ['sophia@syncboard.dev'], creator: 'sara@syncboard.dev', startOffset: -14, dueOffset: -4, est: 10, logged: 9.5, label: { name: 'Research', color: '#8B5CF6' } },
          { title: 'Synthesize onboarding drop-off heatmap findings', status: 'Review', priority: 'High', assignees: ['sophia@syncboard.dev'], creator: 'chloe@syncboard.dev', startOffset: -4, dueOffset: 2, est: 5, logged: 4, label: { name: 'Insights', color: '#0EA5E9' } },
          { title: 'Prototype AI Task Assistant inline suggestion popover', status: 'In Progress', priority: 'Medium', assignees: ['sara@syncboard.dev'], creator: 'sophia@syncboard.dev', startOffset: -2, dueOffset: 5, est: 6, logged: 3, label: { name: 'Prototype', color: '#EC4899' } },
          { title: 'Run card-sorting study for Settings & Profile tabs', status: 'Done', priority: 'Medium', assignees: ['sophia@syncboard.dev'], creator: 'sara@syncboard.dev', startOffset: -9, dueOffset: -3, est: 4, logged: 4, label: { name: 'IA', color: '#10B981' } },
          { title: 'Recruit 10 enterprise PMs for Q1 discovery calls', status: 'Todo', priority: 'High', assignees: ['sophia@syncboard.dev', 'chloe@syncboard.dev'], creator: 'sara@syncboard.dev', startOffset: 1, dueOffset: 8, est: 4, logged: 0, label: { name: 'Recruitment', color: '#F59E0B' } },
          { title: 'Benchmark drag-and-drop latency perception across browsers', status: 'In Progress', priority: 'Low', assignees: ['ethan@syncboard.dev'], creator: 'alex@syncboard.dev', startOffset: -1, dueOffset: 6, est: 3, logged: 1, label: { name: 'UX', color: '#6366F1' } },
          { title: 'Create clickable mobile app prototype for stakeholder signoff', status: 'Todo', priority: 'Medium', assignees: ['sara@syncboard.dev'], creator: 'sara@syncboard.dev', startOffset: 2, dueOffset: 10, est: 6, logged: 0, label: { name: 'Mobile', color: '#8B5CF6' } },
          { title: 'Archive Q3 user feedback recordings in Notion', status: 'Done', priority: 'Low', assignees: ['sophia@syncboard.dev'], creator: 'sophia@syncboard.dev', startOffset: -11, dueOffset: -7, est: 2, logged: 2, label: { name: 'Ops', color: '#10B981' } }
        ]
      },
      {
        workspace: 'Operations & HR',
        name: 'Employee Onboarding',
        description: '30-60-90 day onboarding checklists, IT provisioning, and culture orientation.',
        background: '#0F172A',
        createdBy: 'omar@syncboard.dev',
        tasks: [
          { title: 'Update engineering laptop & GitHub SSO provisioning guide', status: 'Done', priority: 'High', assignees: ['omar@syncboard.dev', 'marcus@syncboard.dev'], creator: 'omar@syncboard.dev', startOffset: -10, dueOffset: -4, est: 4, logged: 4, label: { name: 'IT Ops', color: '#0EA5E9' } },
          { title: 'Prepare December new-hire welcome cohort schedule', status: 'In Progress', priority: 'High', assignees: ['hannah@syncboard.dev'], creator: 'omar@syncboard.dev', startOffset: -3, dueOffset: 3, est: 5, logged: 2.5, label: { name: 'Onboarding', color: '#10B981' } },
          { title: 'Review annual security & SOC2 awareness training deck', status: 'Review', priority: 'Urgent', assignees: ['omar@syncboard.dev'], creator: 'admin@syncboard.dev', startOffset: -5, dueOffset: 1, est: 4, logged: 3.5, label: { name: 'Compliance', color: '#EF4444' } },
          { title: 'Automate Day-1 Slack & SyncBoard workspace invites', status: 'In Progress', priority: 'Medium', assignees: ['marcus@syncboard.dev'], creator: 'omar@syncboard.dev', startOffset: -2, dueOffset: 6, est: 5, logged: 2, label: { name: 'Automation', color: '#6366F1' } },
          { title: 'Collect 30-day onboarding survey feedback from Q3 hires', status: 'Done', priority: 'Low', assignees: ['hannah@syncboard.dev'], creator: 'omar@syncboard.dev', startOffset: -8, dueOffset: -2, est: 2, logged: 2, label: { name: 'Survey', color: '#F59E0B' } },
          { title: 'Publish updated remote-work stipend & travel policy', status: 'Todo', priority: 'Medium', assignees: ['omar@syncboard.dev'], creator: 'omar@syncboard.dev', startOffset: 1, dueOffset: 9, est: 3, logged: 0, label: { name: 'Policy', color: '#8B5CF6' } },
          { title: 'Assign onboarding buddies for incoming Product hires', status: 'Todo', priority: 'Medium', assignees: ['priya@syncboard.dev', 'hannah@syncboard.dev'], creator: 'omar@syncboard.dev', startOffset: 2, dueOffset: 7, est: 2, logged: 0, label: { name: 'Mentorship', color: '#EC4899' } },
          { title: 'Order branded welcome kits for Q1 new joiners', status: 'Todo', priority: 'Low', assignees: ['hannah@syncboard.dev'], creator: 'chloe@syncboard.dev', startOffset: 4, dueOffset: 14, est: 2, logged: 0, label: { name: 'Culture', color: '#10B981' } }
        ]
      },
      {
        workspace: 'Operations & HR',
        name: 'Q1 Recruitment Pipeline',
        description: 'Open requisitions, interview scorecards, and candidate experience.',
        background: '#6366F1',
        createdBy: 'hannah@syncboard.dev',
        tasks: [
          { title: 'Publish Senior Backend Engineer job spec & scorecard', status: 'Done', priority: 'Urgent', assignees: ['hannah@syncboard.dev', 'marcus@syncboard.dev'], creator: 'omar@syncboard.dev', startOffset: -12, dueOffset: -5, est: 4, logged: 4, label: { name: 'Engineering', color: '#6366F1' } },
          { title: 'Screen 15 shortlisted Staff Product Designer portfolios', status: 'In Progress', priority: 'High', assignees: ['hannah@syncboard.dev'], creator: 'omar@syncboard.dev', startOffset: -3, dueOffset: 2, est: 6, logged: 3.5, label: { name: 'Design Hiring', color: '#EC4899' } },
          { title: 'Calibrate technical system-design interview rubric', status: 'Review', priority: 'High', assignees: ['admin@syncboard.dev', 'marcus@syncboard.dev'], creator: 'hannah@syncboard.dev', startOffset: -4, dueOffset: 1, est: 3, logged: 3, label: { name: 'Rubric', color: '#F59E0B' } },
          { title: 'Schedule final panel interviews for Growth Marketing Lead', status: 'In Progress', priority: 'High', assignees: ['chloe@syncboard.dev', 'hannah@syncboard.dev'], creator: 'omar@syncboard.dev', startOffset: -1, dueOffset: 4, est: 3, logged: 1.5, label: { name: 'Marketing', color: '#10B981' } },
          { title: 'Send offer letter & equity breakdown to QA Engineer finalist', status: 'Done', priority: 'Urgent', assignees: ['omar@syncboard.dev'], creator: 'hannah@syncboard.dev', startOffset: -6, dueOffset: -1, est: 2, logged: 2, label: { name: 'Offer', color: '#10B981' } },
          { title: 'Audit ATS diversity & funnel conversion metrics', status: 'Todo', priority: 'Medium', assignees: ['omar@syncboard.dev'], creator: 'omar@syncboard.dev', startOffset: 2, dueOffset: 10, est: 4, logged: 0, label: { name: 'Analytics', color: '#0EA5E9' } },
          { title: 'Host campus recruiting info session at partner universities', status: 'Todo', priority: 'Low', assignees: ['hannah@syncboard.dev'], creator: 'omar@syncboard.dev', startOffset: 5, dueOffset: 18, est: 5, logged: 0, label: { name: 'University', color: '#8B5CF6' } },
          { title: 'Refresh careers page team testimonials', status: 'Todo', priority: 'Low', assignees: ['chloe@syncboard.dev'], creator: 'hannah@syncboard.dev', startOffset: 3, dueOffset: 12, est: 3, logged: 0, label: { name: 'Employer Brand', color: '#EC4899' } }
        ]
      }
    ];

    let createdBoardsCount = 0;
    let createdCardsCount = 0;
    const sampleCardsForExtras = [];

    for (const bSpec of boardSpecs) {
      const ws = workspacesByName[bSpec.workspace];
      let board = await Board.findOne({ name: bSpec.name, workspace: ws._id });
      if (!board) {
        board = await Board.create({
          name: bSpec.name,
          description: bSpec.description,
          background: bSpec.background,
          workspace: ws._id,
          createdBy: u(bSpec.createdBy)._id,
          starredBy: [u(bSpec.createdBy)._id]
        });
        createdBoardsCount += 1;
      }

      // Ensure 4 lists: Todo, In Progress, Review, Done
      const listNames = ['Todo', 'In Progress', 'Review', 'Done'];
      const listsByName = {};
      for (let i = 0; i < listNames.length; i++) {
        let list = await List.findOne({ name: listNames[i], board: board._id });
        if (!list) {
          list = await List.create({
            name: listNames[i],
            board: board._id,
            position: (i + 1) * 1000
          });
        }
        listsByName[listNames[i]] = list;
      }

      const boardCards = [];
      for (let idx = 0; idx < bSpec.tasks.length; idx++) {
        const t = bSpec.tasks[idx];
        let card = await Card.findOne({ title: t.title, board: board._id });
        if (!card) {
          const creatorUser = u(t.creator);
          const assigneeIds = t.assignees.map((email) => u(email)._id);
          const timeLogs =
            t.logged > 0
              ? [
                  {
                    user: assigneeIds[0],
                    hours: t.logged,
                    note: 'Sprint implementation & verification',
                    date: dayOffset(Math.min(0, t.startOffset + 1))
                  }
                ]
              : [];

          card = await Card.create({
            title: t.title,
            description: `${t.title}. Coordinated within ${bSpec.workspace} (${bSpec.name}) with full acceptance criteria and stakeholder review.`,
            board: board._id,
            list: listsByName[t.status]._id,
            position: (idx + 1) * 1000,
            createdBy: creatorUser._id,
            assignedTo: assigneeIds,
            priority: t.priority,
            startDate: dayOffset(t.startOffset),
            dueDate: dayOffset(t.dueOffset),
            labels: [t.label],
            checklist: [
              { title: 'Define acceptance criteria & scope', completed: true },
              { title: 'Implement & test core changes', completed: t.status === 'Review' || t.status === 'Done' },
              { title: 'Peer review & stakeholder sign-off', completed: t.status === 'Done' }
            ],
            timeTracking: {
              estimatedHours: t.est,
              loggedHours: t.logged,
              logs: timeLogs
            },
            attachments:
              idx % 3 === 0
                ? [
                    {
                      name: `${bSpec.name} – Spec Document`,
                      url: 'https://docs.syncboard.dev/specs/sample-spec',
                      mimeType: 'text/url',
                      uploadedBy: creatorUser._id
                    }
                  ]
                : []
          });
          createdCardsCount += 1;

          // Add realistic comments on every second card
          if (idx % 2 === 0) {
            await Comment.create({
              card: card._id,
              author: creatorUser._id,
              content: `Kicking off "${t.title}". Please flag any blockers in the comments.`
            });
            if (assigneeIds[0].toString() !== creatorUser._id.toString()) {
              await Comment.create({
                card: card._id,
                author: assigneeIds[0],
                content: `On it! Current status is ${t.status} and tracking toward the target due date.`
              });
            }
          }
        }
        boardCards.push(card);
        sampleCardsForExtras.push({ card, ws, board });
      }

      // Add a dependency between task 2 and task 0 if not yet linked
      if (boardCards.length >= 3 && (!boardCards[2].dependencies || boardCards[2].dependencies.length === 0)) {
        boardCards[2].dependencies = [boardCards[0]._id];
        await boardCards[2].save();
      }
    }
    console.log(`✅ Verified ${boardSpecs.length} boards and ${sampleCardsForExtras.length} tasks (newly created: ${createdBoardsCount} boards, ${createdCardsCount} tasks)`);

    // 4. Seed Meaningful Announcements (idempotent by title)
    const announcementSpecs = [
      {
        title: 'Welcome to the new SyncBoard workspace!',
        message: 'Explore Kanban boards, Timeline/Gantt views, Cmd+K Global Search, and Workflow Automations across your teams.',
        targetAudience: 'ALL',
        priority: 'HIGH',
        createdBy: u('superadmin@syncboard.dev')._id
      },
      {
        title: 'Sprint 1 planning is now open.',
        message: 'Workspace admins and team leads can now finalize task estimates, dependencies, and Q4 sprint priorities.',
        targetAudience: 'ALL',
        priority: 'MEDIUM',
        createdBy: u('superadmin@syncboard.dev')._id
      },
      {
        title: 'Product release review scheduled.',
        message: 'Cross-functional release readiness review for TechNova v2.0 is scheduled for Friday at 10:00 AM.',
        targetAudience: 'WORKSPACE_ADMINS',
        priority: 'HIGH',
        createdBy: u('superadmin@syncboard.dev')._id
      },
      {
        title: 'Monthly team performance update.',
        message: 'Check the Analytics page for updated completion velocity, member workload distribution, and CSV export reports.',
        targetAudience: 'ALL',
        priority: 'LOW',
        createdBy: u('superadmin@syncboard.dev')._id
      }
    ];

    for (const ann of announcementSpecs) {
      const exists = await Announcement.findOne({ title: ann.title });
      if (!exists) {
        await Announcement.create(ann);
      }
    }

    // 5. Seed Automation Rules across workspaces (idempotent by name + workspace)
    const ruleSpecs = [
      {
        workspace: workspacesByName['TechNova – Product Development']._id,
        name: 'Escalate Urgent Tasks to Alert',
        description: 'Automatically notify assigned engineers when a task is marked Urgent.',
        trigger: 'PRIORITY_CHANGED',
        conditions: [{ field: 'priority', operator: 'equals', value: 'Urgent' }],
        actions: [{ type: 'SEND_NOTIFICATION', params: { message: 'Urgent task requires immediate attention!' } }],
        executionCount: 4,
        createdBy: u('admin@syncboard.dev')._id
      },
      {
        workspace: workspacesByName['Marketing & Growth']._id,
        name: 'Tag Newly Created Campaign Tasks',
        description: 'Adds a Review Needed label whenever a new campaign task is created.',
        trigger: 'TASK_CREATED',
        conditions: [],
        actions: [{ type: 'ADD_LABEL', params: { name: 'Campaign', color: '#10B981' } }],
        executionCount: 7,
        createdBy: u('chloe@syncboard.dev')._id
      },
      {
        workspace: workspacesByName['Design Studio']._id,
        name: 'Log Card Movement in Design Reviews',
        description: 'Records an audit note whenever design deliverables move stages.',
        trigger: 'CARD_MOVED',
        conditions: [],
        actions: [{ type: 'LOG_ACTIVITY', params: { description: 'Design stage transition logged automatically.' } }],
        executionCount: 11,
        createdBy: u('sara@syncboard.dev')._id
      }
    ];

    for (const r of ruleSpecs) {
      const exists = await AutomationRule.findOne({ name: r.name, workspace: r.workspace });
      if (!exists) {
        await AutomationRule.create(r);
      }
    }

    // 6. Seed Pending Workspace Invitations (idempotent by email + workspace)
    const inviteSpecs = [
      {
        workspace: workspacesByName['TechNova – Product Development']._id,
        email: 'new.engineer@technova.dev',
        invitedBy: u('admin@syncboard.dev')._id,
        role: 'member'
      },
      {
        workspace: workspacesByName['Marketing & Growth']._id,
        email: 'growth.analyst@technova.dev',
        invitedBy: u('chloe@syncboard.dev')._id,
        role: 'member'
      }
    ];

    for (const inv of inviteSpecs) {
      const exists = await Invitation.findOne({ email: inv.email, workspace: inv.workspace });
      if (!exists) {
        await Invitation.create({
          ...inv,
          token: crypto.randomBytes(20).toString('hex'),
          expiresAt: dayOffset(7),
          status: 'pending'
        });
      }
    }

    // 7. Seed initial Activities, Notifications & AuditLogs only if empty
    const activityCount = await Activity.countDocuments();
    if (activityCount === 0 && sampleCardsForExtras.length > 0) {
      const activities = sampleCardsForExtras.slice(0, 12).map(({ card, ws, board }, i) => ({
        workspace: ws._id,
        board: board._id,
        card: card._id,
        actor: card.createdBy,
        action: i % 2 === 0 ? 'card:create' : 'card:update',
        description: `${i % 2 === 0 ? 'Created' : 'Updated'} task "${card.title}" in ${board.name}`,
        createdAt: dayOffset(-i)
      }));
      await Activity.insertMany(activities);
    }

    const notifCount = await Notification.countDocuments();
    if (notifCount === 0) {
      await Notification.insertMany([
        {
          recipient: u('admin@syncboard.dev')._id,
          sender: u('priya@syncboard.dev')._id,
          type: 'assignment',
          title: 'Sprint 1 Planning',
          message: 'Priya Nair assigned you to review Q4 roadmap deliverables.',
          isRead: false
        },
        {
          recipient: u('alex@syncboard.dev')._id,
          sender: u('admin@syncboard.dev')._id,
          type: 'assignment',
          title: 'Task Assigned',
          message: 'Sarah Connor assigned you to "Optimize Lighthouse core web vitals & LCP images".',
          isRead: false
        },
        {
          recipient: u('superadmin@syncboard.dev')._id,
          sender: u('admin@syncboard.dev')._id,
          type: 'system',
          title: 'Platform Health',
          message: 'All 4 enterprise workspaces and 9 boards are active.',
          isRead: true
        }
      ]);
    }

    const auditCount = await AuditLog.countDocuments();
    if (auditCount === 0) {
      await AuditLog.insertMany([
        {
          actor: u('superadmin@syncboard.dev')._id,
          action: 'PLATFORM_INITIALIZED',
          targetType: 'System',
          description: 'SyncBoard v2.0 Enterprise SaaS environment seeded with 4 workspaces and 18+ users.'
        },
        {
          actor: u('superadmin@syncboard.dev')._id,
          action: 'USER_STATUS_SUSPENDED',
          targetType: 'User',
          targetId: u('suspended.demo@syncboard.dev')._id,
          description: 'Suspended former contractor demo account (suspended.demo@syncboard.dev).'
        }
      ]);
    }

    console.log('\n======================================================');
    console.log('🚀 SyncBoard Enterprise v2.0 Seeding Complete!');
    console.log('======================================================');
    console.log('All demo accounts use password: Password123!');
    console.log('Super Admin:    superadmin@syncboard.dev');
    console.log('Workspace Admin: admin@syncboard.dev (TechNova)');
    console.log('                 chloe@syncboard.dev (Marketing & Growth)');
    console.log('                 sara@syncboard.dev  (Design Studio)');
    console.log('                 omar@syncboard.dev  (Operations & HR)');
    console.log('Members:        alex@syncboard.dev, marcus@syncboard.dev, etc.');
    console.log('======================================================\n');

    await mongoose.disconnect();
    process.exit(0);
  } catch (error) {
    console.error('❌ Seeding failed:', error);
    process.exit(1);
  }
};

seedData();
