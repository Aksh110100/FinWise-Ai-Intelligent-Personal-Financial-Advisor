import { Request, Response } from 'express';
import { ReportsAnalyticsService } from '../services/reports-analytics.service';
import { ReportService } from '../services/report.service';
import { prisma } from '../config/prisma';

const sendSuccess = (res: Response, data: any, message = 'Success') => {
  res.status(200).json({ success: true, message, data });
};

const sendError = (res: Response, message: string, status = 400) => {
  res.status(status).json({ success: false, message });
};

export class ReportController {
  static async getOverview(req: Request, res: Response) {
    try {
      const userId = (req as any).user.id;
      const period = req.query.period as string;
      const comparison = req.query.comparison as string;
      const startDate = req.query.startDate as string | undefined;
      const endDate = req.query.endDate as string | undefined;

      const data = await ReportsAnalyticsService.getOverviewSnapshot(userId, period, comparison, startDate, endDate);
      return sendSuccess(res, data);
    } catch (error: any) {
      console.error('getOverview error:', error);
      return sendError(res, 'Internal server error', 500);
    }
  }

  static async exportCSV(req: Request, res: Response) {
    try {
      const userId = (req as any).user.id;
      const period = (req.query.period as string) || 'Last 6 Months';
      const comparison = (req.query.comparison as string) || 'Previous Period';
      const startDate = req.query.startDate as string | undefined;
      const endDate = req.query.endDate as string | undefined;

      const snapshot = await ReportsAnalyticsService.getOverviewSnapshot(userId, period, comparison, startDate, endDate);
      const csv = ReportsAnalyticsService.generateCSVReport(snapshot);
      const today = new Date().toISOString().slice(0, 10);

      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader('Content-Disposition', `attachment; filename="FinWise-AI-Financial-Report-${today}.csv"`);
      return res.status(200).send(csv);
    } catch (error: any) {
      console.error('exportCSV error:', error);
      return sendError(res, 'Internal server error', 500);
    }
  }

  static async generatePDF(req: Request, res: Response) {
    try {
      const userId = (req as any).user.id;
      const period = (req.query.period as string) || (req.body?.period as string) || 'Last 6 Months';
      const comparison = (req.query.comparison as string) || (req.body?.comparison as string) || 'Previous Period';
      const startDate = (req.query.startDate as string) || (req.body?.startDate as string) || undefined;
      const endDate = (req.query.endDate as string) || (req.body?.endDate as string) || undefined;

      const [dbUser, snapshot] = await Promise.all([
        prisma.user.findUnique({
          where: { id: userId },
          select: { id: true, name: true, email: true },
        }),
        ReportsAnalyticsService.getOverviewSnapshot(userId, period, comparison, startDate, endDate),
      ]);

      const user = dbUser || { id: userId, name: 'FinWise User', email: '' };
      const today = new Date().toISOString().slice(0, 10);
      const filename = `FinWise-AI-Financial-Report-${today}.pdf`;

      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);

      ReportService.generateOverviewReportPDF(user, snapshot, res);
    } catch (error: any) {
      console.error('generatePDF error:', error);
      if (!res.headersSent) {
        return sendError(res, 'Internal server error', 500);
      }
    }
  }
}
