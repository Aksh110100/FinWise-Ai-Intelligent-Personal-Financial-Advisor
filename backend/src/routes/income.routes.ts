import { Router } from 'express';
import { IncomeController } from '../controllers/income.controller';
import { requireAuth } from '../middleware/auth.middleware';

const router = Router();

router.use(requireAuth);

router.post('/', IncomeController.createIncome);
router.get('/', IncomeController.getIncomes);
router.get('/summary', IncomeController.getSummary);
router.get('/:id', IncomeController.getIncomeById);
router.patch('/:id', IncomeController.updateIncome);
router.put('/:id', IncomeController.updateIncome);
router.delete('/:id', IncomeController.deleteIncome);

export default router;
