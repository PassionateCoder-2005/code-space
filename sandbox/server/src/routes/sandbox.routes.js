import {Router} from "express";
import { createPod } from "../kubernetes/pod.js";
import { createService } from "../kubernetes/service.js";
import { createSandboxKey } from "../config/redis.js";
import { v7 as uuid } from 'uuid';
import projectModel from "../models/project.models.js";
import { authMiddleware } from "../middleware/auth.middleware.js";

const router = Router();

router.get("/health", (req, res) => {
  return res.status(200).json({
    status: "ok",
    message: "Hello from the sandbox server!",
  });
})
router.post("/project", authMiddleware, async (req, res) => {
    const { projectName } = req.body;
    if (!projectName) {
        return res.status(400).json({
            status: "error",
            message: "Project name is required",
        });
    }
    const project = await projectModel.create({
        user: req.user.id,
        projectName,
    });
    return res.status(201).json({
        status: "created",
        message: `Project created with ID: ${project._id}`,
    });
});

router.post("/create",authMiddleware, async (req, res) => {
    const projectId = req.body.projectId;
    const project=await projectModel.findOne({ _id: projectId ,user:req.user.id });
    if(!project){
        return res.status(404).json({
            status: "not found",
            message: "Project not found or you do not have permission to access it",
            project
        });
    }

  const sandboxId = uuid();
  await Promise.all([
    createPod(sandboxId,projectId),
    createService(sandboxId),
    createSandboxKey(sandboxId)
  ]);
  return res.status(201).json({
    status: "created",
    message: `Sandbox created with ID: ${sandboxId}`,
    previewUrl: `http://${sandboxId}.preview.localhost`,
  });
});

router.get("/projects", authMiddleware, async (req, res) => {
    const projects = await projectModel.find({ user: req.user.id });
    return res.status(200).json({
        status: "ok",
        projects: projects.map(project => ({
            id: project._id,
            projectName: project.projectName,
        })),
    });
});


export default router;