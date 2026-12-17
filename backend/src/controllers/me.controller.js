import { deleteAllMyData } from '../services/account.service.js';

export async function deleteMeController(req, res) {
  const data = await deleteAllMyData({
    user: req.user,
    db: req.prisma,
    admin: req.app?.locals?.adminClient,
  });
  res.status(200).json({ success: true, data });
}
