import { Request, Response } from 'express';
import { sendSuccess, sendError } from '../utils/response';
import { IncomeService } from '../services/income.service';
import {
  createIncomeSchema,
  updateIncomeSchema,
  incomeQuerySchema,
  incomeSummaryQuerySchema,
} from '../validators/income.validator';
import { ZodError } from 'zod';

export class IncomeController {
  static async createIncome(req: Request, res: Response) {
    try {
      const parsed = createIncomeSchema.parse(req.body);
      const userId = (req as any).user.id;
      const income = await IncomeService.createIncome(userId, parsed);
      return sendSuccess(res, { income }, 'Income created successfully', 201);
    } catch (error) {
      if (error instanceof ZodError) {
        return sendError(res, 'Validation error', 400, error.errors);
      }
      console.error('Error creating income:', error);
      return sendError(res, 'Internal server error', 500);
    }
  }

  static async getIncomes(req: Request, res: Response) {
    try {
      const parsedQuery = incomeQuerySchema.parse(req.query);
      const userId = (req as any).user.id;
      const result = await IncomeService.getIncomes(userId, parsedQuery);
      return sendSuccess(res, result);
    } catch (error) {
      if (error instanceof ZodError) {
        return sendError(res, 'Validation error', 400, error.errors);
      }
      console.error('Error fetching incomes:', error);
      return sendError(res, 'Internal server error', 500);
    }
  }

  static async getSummary(req: Request, res: Response) {
    try {
      const parsedQuery = incomeSummaryQuerySchema.parse(req.query);
      const userId = (req as any).user.id;
      const summary = await IncomeService.getSummary(userId, parsedQuery);
      return sendSuccess(res, summary);
    } catch (error) {
      if (error instanceof ZodError) {
        return sendError(res, 'Validation error', 400, error.errors);
      }
      console.error('Error fetching income summary:', error);
      return sendError(res, 'Internal server error', 500);
    }
  }

  static async getIncomeById(req: Request, res: Response) {
    try {
      const userId = (req as any).user.id;
      const { id } = req.params;
      const income = await IncomeService.getIncomeById(userId, id);
      if (!income) return sendError(res, 'Income not found', 404);
      return sendSuccess(res, { income });
    } catch (error) {
      console.error('Error fetching income:', error);
      return sendError(res, 'Internal server error', 500);
    }
  }

  static async updateIncome(req: Request, res: Response) {
    try {
      const parsed = updateIncomeSchema.parse(req.body);
      const userId = (req as any).user.id;
      const { id } = req.params;
      const income = await IncomeService.updateIncome(userId, id, parsed);
      if (!income) return sendError(res, 'Income not found or unauthorized', 404);
      return sendSuccess(res, { income }, 'Income updated successfully');
    } catch (error) {
      if (error instanceof ZodError) {
        return sendError(res, 'Validation error', 400, error.errors);
      }
      console.error('Error updating income:', error);
      return sendError(res, 'Internal server error', 500);
    }
  }

  static async deleteIncome(req: Request, res: Response) {
    try {
      const userId = (req as any).user.id;
      const { id } = req.params;
      const deleted = await IncomeService.deleteIncome(userId, id);
      if (!deleted) return sendError(res, 'Income not found', 404);
      return sendSuccess(res, { deleted: true }, 'Income deleted successfully');
    } catch (error) {
      console.error('Error deleting income:', error);
      return sendError(res, 'Internal server error', 500);
    }
  }
}
