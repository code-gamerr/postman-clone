import { Router } from "express";
import { sendSuccess } from "../../common/envelope.js";
import { AppError } from "../../common/errors.js";
import { authenticate } from "../../common/middleware/authenticate.js";
import { validateBody } from "../../common/middleware/validate.js";
import { z } from "zod";
import { User } from "../../models/User.js";
import { Membership } from "../../models/Membership.js";
import { Workspace } from "../../models/Workspace.js";

const updateUserSchema = z.object({
  name: z.string().min(1).max(120).optional(),
  avatarUrl: z.string().url().nullable().optional(),
});

export const usersRouter = Router();
usersRouter.use(authenticate);

usersRouter.get("/me", async (req, res, next) => {
  try {
    const user = await User.findById(req.user!.id).lean();
    if (!user) return next(new AppError("NOT_FOUND", "User not found", 404));
    return sendSuccess(res, {
      id: user._id.toString(),
      email: user.email,
      name: user.name,
      avatarUrl: user.avatarUrl,
      emailVerified: user.emailVerified,
    });
  } catch (err) {
    return next(err);
  }
});

usersRouter.patch("/me", validateBody(updateUserSchema), async (req, res, next) => {
  try {
    const user = await User.findById(req.user!.id);
    if (!user) return next(new AppError("NOT_FOUND", "User not found", 404));
    if (req.body.name) user.name = req.body.name;
    if (req.body.avatarUrl !== undefined) user.avatarUrl = req.body.avatarUrl;
    await user.save();
    return sendSuccess(res, { id: user._id.toString(), name: user.name, avatarUrl: user.avatarUrl });
  } catch (err) {
    return next(err);
  }
});

usersRouter.get("/me/export", async (req, res, next) => {
  try {
    const user = await User.findById(req.user!.id).lean();
    const memberships = await Membership.find({ userId: req.user!.id }).lean();
    const workspaces = await Workspace.find({ _id: { $in: memberships.map((m) => m.workspaceId) } }).lean();
    return sendSuccess(res, { user, memberships, workspaces });
  } catch (err) {
    return next(err);
  }
});

usersRouter.delete("/me", async (req, res, next) => {
  try {
    await Membership.deleteMany({ userId: req.user!.id });
    await User.deleteOne({ _id: req.user!.id });
    return sendSuccess(res, { deleted: true });
  } catch (err) {
    return next(err);
  }
});
