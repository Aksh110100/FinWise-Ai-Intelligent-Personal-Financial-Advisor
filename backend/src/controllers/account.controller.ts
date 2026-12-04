import { Request, Response } from 'express';
import { AccountService } from '../services/account.service';
import {
  createAccountSchema,
  updateAccountSchema,
  accountQuerySchema,
} from '../validators/account.validators';
import { sendSuccess, sendError } from '../utils/response';

export class AccountController {
  static async createAccount(req: Request, res: Response) {
    try {
      const parsed = createAccountSchema.parse(req.body);
      const userId = (req as any).user.id;
      const account = await AccountService.createAccount(userId, parsed);
      return sendSuccess(res, { account }, 'Account created successfully', 201);
    } catch (error: any) {
      if (error.name === 'ZodError') {
        return sendError(res, 'Validation failed', 400, error.errors);
      }
      console.error('createAccount error:', error);
      return sendError(res, 'Internal server error', 500);
    }
  }

  static async getAccounts(req: Request, res: Response) {
    try {
      const userId = (req as any).user.id;
      const query = accountQuerySchema.parse(req.query);
      const result = await AccountService.getAccounts(userId, query);
      return sendSuccess(res, result);
    } catch (error: any) {
      if (error.name === 'ZodError') {
        return sendError(res, 'Invalid query parameters', 400, error.errors);
      }
      console.error('getAccounts error:', error);
      return sendError(res, 'Internal server error', 500);
    }
  }

  static async getAccountById(req: Request, res: Response) {
    try {
      const userId = (req as any).user.id;
      const account = await AccountService.getAccountById(userId, req.params.id);
      if (!account) return sendError(res, 'Account not found', 404);
      return sendSuccess(res, { account });
    } catch (error) {
      console.error('getAccountById error:', error);
      return sendError(res, 'Internal server error', 500);
    }
  }

  static async updateAccount(req: Request, res: Response) {
    try {
      const parsed = updateAccountSchema.parse(req.body);
      const userId = (req as any).user.id;
      const account = await AccountService.updateAccount(userId, req.params.id, parsed);
      return sendSuccess(res, { account }, 'Account updated successfully');
    } catch (error: any) {
      if (error.name === 'ZodError') {
        return sendError(res, 'Validation failed', 400, error.errors);
      }
      if (error.message === 'Account not found') {
        return sendError(res, 'Account not found', 404);
      }
      console.error('updateAccount error:', error);
      return sendError(res, 'Internal server error', 500);
    }
  }

  static async deleteAccount(req: Request, res: Response) {
    try {
      const userId = (req as any).user.id;
      await AccountService.deleteAccount(userId, req.params.id);
      return sendSuccess(res, null, 'Account deleted successfully');
    } catch (error: any) {
      if (error.message === 'Account not found') {
        return sendError(res, 'Account not found', 404);
      }
      console.error('deleteAccount error:', error);
      return sendError(res, 'Internal server error', 500);
    }
  }
}
