import { Router } from 'express';
import { AccountController } from '../controllers/account.controller';
import { requireAuth } from '../middleware/auth.middleware';

const router = Router();

router.use(requireAuth);

router.post('/', AccountController.createAccount);
router.get('/', AccountController.getAccounts);
router.get('/:id', AccountController.getAccountById);
router.patch('/:id', AccountController.updateAccount);
router.delete('/:id', AccountController.deleteAccount);

export default router;
