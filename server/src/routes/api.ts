import { Router } from 'express';
import prisma from '../db.js';
import { authMiddleware } from '../middleware/auth.js';
import { checkProjectRole } from '../middleware/rbac.js';

const router = Router();

// ==========================================
// AUTH & USER ROUTES
// ==========================================

router.post('/auth/sync-user', authMiddleware, async (req, res) => {
  const user = req.user!;
  const { name } = req.body;

  try {
    const syncedUser = await prisma.user.upsert({
      where: { id: user.uid },
      update: { email: user.email, name: name || user.email.split('@')[0] },
      create: {
        id: user.uid,
        email: user.email,
        name: name || user.email.split('@')[0],
      },
    });
    res.json({ message: 'User synced successfully', user: syncedUser });
  } catch (error: any) {
    console.error('Error syncing user:', error);
    res.status(500).json({ error: 'Failed to sync user', details: error.message });
  }
});

// ==========================================
// PROJECT ROUTES
// ==========================================

router.get('/projects', authMiddleware, async (req, res) => {
  const user = req.user!;
  try {
    const memberships = await prisma.projectMember.findMany({
      where: { userId: user.uid },
      include: {
        project: {
          include: {
            members: {
              include: { user: { select: { id: true, name: true, email: true } } },
            },
          },
        },
      },
    });
    
    const projects = memberships.map((m) => ({
      id: m.project.id,
      name: m.project.name,
      description: m.project.description,
      createdAt: m.project.createdAt,
      updatedAt: m.project.updatedAt,
      members: m.project.members,
      role: m.role,
    }));
    res.json(projects);
  } catch (error: any) {
    console.error('Error fetching projects:', error);
    res.status(500).json({ error: 'Failed to fetch projects', details: error.message });
  }
});

router.post('/projects', authMiddleware, async (req, res) => {
  const user = req.user!;
  const { name, description } = req.body;

  if (!name) {
    return res.status(400).json({ error: 'Project name is required' });
  }

  try {
    const project = await prisma.$transaction(async (tx) => {
      const p = await tx.project.create({
        data: { name, description },
      });
      await tx.projectMember.create({
        data: {
          role: 'ADMIN',
          userId: user.uid,
          projectId: p.id,
        },
      });
      return p;
    });
    res.status(201).json({ ...project, role: 'ADMIN' });
  } catch (error: any) {
    console.error('Error creating project:', error);
    res.status(500).json({ error: 'Failed to create project', details: error.message });
  }
});

router.get('/projects/:projectId', authMiddleware, checkProjectRole(['ADMIN', 'MEMBER']), async (req, res) => {
  const { projectId } = req.params;
  try {
    const project = await prisma.project.findUnique({
      where: { id: projectId },
      include: {
        members: {
          include: { user: { select: { id: true, name: true, email: true } } },
        },
        tasks: {
          include: {
            assignee: { select: { id: true, name: true, email: true } },
            creator: { select: { id: true, name: true, email: true } },
          },
        },
      },
    });

    if (!project) {
      return res.status(404).json({ error: 'Project not found' });
    }

    res.json({
      ...project,
      role: req.projectMember?.role,
    });
  } catch (error: any) {
    console.error('Error fetching project details:', error);
    res.status(500).json({ error: 'Failed to fetch project details', details: error.message });
  }
});

router.put('/projects/:projectId', authMiddleware, checkProjectRole(['ADMIN']), async (req, res) => {
  const { projectId } = req.params;
  const { name, description } = req.body;

  try {
    const updated = await prisma.project.update({
      where: { id: projectId },
      data: { name, description },
    });
    res.json(updated);
  } catch (error: any) {
    console.error('Error updating project:', error);
    res.status(500).json({ error: 'Failed to update project', details: error.message });
  }
});

router.delete('/projects/:projectId', authMiddleware, checkProjectRole(['ADMIN']), async (req, res) => {
  const { projectId } = req.params;
  try {
    await prisma.project.delete({
      where: { id: projectId },
    });
    res.json({ message: 'Project deleted successfully' });
  } catch (error: any) {
    console.error('Error deleting project:', error);
    res.status(500).json({ error: 'Failed to delete project', details: error.message });
  }
});

// ==========================================
// MEMBER WORKSPACE ROUTES
// ==========================================

router.post('/projects/:projectId/members', authMiddleware, checkProjectRole(['ADMIN']), async (req, res) => {
  const { projectId } = req.params;
  const { email, role } = req.body;

  if (!email) {
    return res.status(400).json({ error: 'User email is required' });
  }

  const formattedRole = role === 'ADMIN' ? 'ADMIN' : 'MEMBER';

  try {
    const targetUser = await prisma.user.findUnique({
      where: { email },
    });

    if (!targetUser) {
      return res.status(404).json({ error: 'User not found in system. They must sign up first.' });
    }

    const existing = await prisma.projectMember.findUnique({
      where: {
        userId_projectId: {
          userId: targetUser.id,
          projectId,
        },
      },
    });

    if (existing) {
      return res.status(400).json({ error: 'User is already a member of this project' });
    }

    const membership = await prisma.projectMember.create({
      data: {
        role: formattedRole,
        userId: targetUser.id,
        projectId,
      },
      include: {
        user: { select: { id: true, name: true, email: true } },
      },
    });
    res.status(201).json(membership);
  } catch (error: any) {
    console.error('Error adding member:', error);
    res.status(500).json({ error: 'Failed to add member', details: error.message });
  }
});

router.put('/projects/:projectId/members/:userId', authMiddleware, checkProjectRole(['ADMIN']), async (req, res) => {
  const { projectId, userId } = req.params;
  const { role } = req.body;

  if (!role || !['ADMIN', 'MEMBER'].includes(role)) {
    return res.status(400).json({ error: 'Invalid or missing role' });
  }

  try {
    const membership = await prisma.projectMember.update({
      where: {
        userId_projectId: {
          userId,
          projectId,
        },
      },
      data: { role },
      include: {
        user: { select: { id: true, name: true, email: true } },
      },
    });
    res.json(membership);
  } catch (error: any) {
    console.error('Error updating member role:', error);
    res.status(500).json({ error: 'Failed to update member role', details: error.message });
  }
});

router.delete('/projects/:projectId/members/:userId', authMiddleware, checkProjectRole(['ADMIN']), async (req, res) => {
  const { projectId, userId } = req.params;
  const user = req.user!;

  if (userId === user.uid) {
    return res.status(400).json({ error: 'You cannot remove yourself from the project.' });
  }

  try {
    await prisma.projectMember.delete({
      where: {
        userId_projectId: {
          userId,
          projectId,
        },
      },
    });
    res.json({ message: 'Member removed from project successfully' });
  } catch (error: any) {
    console.error('Error removing member:', error);
    res.status(500).json({ error: 'Failed to remove member', details: error.message });
  }
});

// ==========================================
// TASK WORKSPACE ROUTES
// ==========================================

router.get('/projects/:projectId/tasks', authMiddleware, checkProjectRole(['ADMIN', 'MEMBER']), async (req, res) => {
  const { projectId } = req.params;
  try {
    const tasks = await prisma.task.findMany({
      where: { projectId },
      include: {
        assignee: { select: { id: true, name: true, email: true } },
        creator: { select: { id: true, name: true, email: true } },
      },
    });
    res.json(tasks);
  } catch (error: any) {
    console.error('Error fetching tasks:', error);
    res.status(500).json({ error: 'Failed to fetch tasks', details: error.message });
  }
});

router.post('/projects/:projectId/tasks', authMiddleware, checkProjectRole(['ADMIN', 'MEMBER']), async (req, res) => {
  const { projectId } = req.params;
  const user = req.user!;
  const { title, description, status, priority, dueDate, assigneeId } = req.body;

  if (!title) {
    return res.status(400).json({ error: 'Task title is required' });
  }

  try {
    if (assigneeId) {
      const member = await prisma.projectMember.findUnique({
        where: {
          userId_projectId: {
            userId: assigneeId,
            projectId,
          },
        },
      });
      if (!member) {
        return res.status(400).json({ error: 'Assignee is not a member of this project' });
      }
    }

    const task = await prisma.task.create({
      data: {
        title,
        description,
        status: status || 'TODO',
        priority: priority || 'MEDIUM',
        dueDate: dueDate ? new Date(dueDate) : null,
        projectId,
        assigneeId: assigneeId || null,
        creatorId: user.uid,
      },
      include: {
        assignee: { select: { id: true, name: true, email: true } },
        creator: { select: { id: true, name: true, email: true } },
      },
    });
    res.status(201).json(task);
  } catch (error: any) {
    console.error('Error creating task:', error);
    res.status(500).json({ error: 'Failed to create task', details: error.message });
  }
});

router.put('/projects/:projectId/tasks/:taskId', authMiddleware, checkProjectRole(['ADMIN', 'MEMBER']), async (req, res) => {
  const { projectId, taskId } = req.params;
  const { title, description, status, priority, dueDate, assigneeId } = req.body;

  try {
    const existingTask = await prisma.task.findFirst({
      where: { id: taskId, projectId },
    });

    if (!existingTask) {
      return res.status(404).json({ error: 'Task not found in this project' });
    }

    if (assigneeId) {
      const member = await prisma.projectMember.findUnique({
        where: {
          userId_projectId: {
            userId: assigneeId,
            projectId,
          },
        },
      });
      if (!member) {
        return res.status(400).json({ error: 'Assignee is not a member of this project' });
      }
    }

    const updatedTask = await prisma.task.update({
      where: { id: taskId },
      data: {
        title: title !== undefined ? title : existingTask.title,
        description: description !== undefined ? description : existingTask.description,
        status: status !== undefined ? status : existingTask.status,
        priority: priority !== undefined ? priority : existingTask.priority,
        dueDate: dueDate !== undefined ? (dueDate ? new Date(dueDate) : null) : existingTask.dueDate,
        assigneeId: assigneeId !== undefined ? (assigneeId ? assigneeId : null) : existingTask.assigneeId,
      },
      include: {
        assignee: { select: { id: true, name: true, email: true } },
        creator: { select: { id: true, name: true, email: true } },
      },
    });
    res.json(updatedTask);
  } catch (error: any) {
    console.error('Error updating task:', error);
    res.status(500).json({ error: 'Failed to update task', details: error.message });
  }
});

router.delete('/projects/:projectId/tasks/:taskId', authMiddleware, checkProjectRole(['ADMIN']), async (req, res) => {
  const { projectId, taskId } = req.params;
  try {
    const existingTask = await prisma.task.findFirst({
      where: { id: taskId, projectId },
    });

    if (!existingTask) {
      return res.status(404).json({ error: 'Task not found in this project' });
    }

    await prisma.task.delete({
      where: { id: taskId },
    });
    res.json({ message: 'Task deleted successfully' });
  } catch (error: any) {
    console.error('Error deleting task:', error);
    res.status(500).json({ error: 'Failed to delete task', details: error.message });
  }
});

// ==========================================
// DASHBOARD / STATISTICS ROUTE
// ==========================================

router.get('/projects/:projectId/dashboard', authMiddleware, checkProjectRole(['ADMIN', 'MEMBER']), async (req, res) => {
  const { projectId } = req.params;
  const user = req.user!;

  try {
    const tasks = await prisma.task.findMany({
      where: { projectId },
    });

    const totalTasks = tasks.length;
    const todoCount = tasks.filter((t) => t.status === 'TODO').length;
    const inProgressCount = tasks.filter((t) => t.status === 'IN_PROGRESS').length;
    const inReviewCount = tasks.filter((t) => t.status === 'IN_REVIEW').length;
    const doneCount = tasks.filter((t) => t.status === 'DONE').length;

    const lowCount = tasks.filter((t) => t.priority === 'LOW').length;
    const mediumCount = tasks.filter((t) => t.priority === 'MEDIUM').length;
    const highCount = tasks.filter((t) => t.priority === 'HIGH').length;

    const now = new Date();
    const overdueCount = tasks.filter((t) => {
      if (t.status === 'DONE' || !t.dueDate) return false;
      return new Date(t.dueDate) < now;
    }).length;

    const myTasksCount = tasks.filter((t) => t.assigneeId === user.uid && t.status !== 'DONE').length;

    res.json({
      stats: {
        totalTasks,
        todoCount,
        inProgressCount,
        inReviewCount,
        doneCount,
        lowCount,
        mediumCount,
        highCount,
        overdueCount,
        myTasksCount,
      },
    });
  } catch (error: any) {
    console.error('Error fetching dashboard statistics:', error);
    res.status(500).json({ error: 'Failed to fetch dashboard statistics', details: error.message });
  }
});

export default router;
