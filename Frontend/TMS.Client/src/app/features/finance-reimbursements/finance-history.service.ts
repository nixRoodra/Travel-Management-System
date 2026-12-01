import { Injectable, signal } from '@angular/core';
import { ReimbursementStatus } from '../../shared/models/tms-enums.model';
import { FinanceExpenseClaimDetailDto } from '../finance-expense-reviews/finance-expense-reviews.models';
import { FinanceReimbursementDto } from './finance-reimbursements.models';

export type FinanceHistoryStatus = 'Approved' | 'Rejected' | 'Paid' | 'Pending';

export interface FinanceHistoryEntry {
  key: string;
  expenseClaimId: number;
  reimbursementId: number | null;
  employeeName: string;
  employeeCode: string;
  destination: string;
  amount: number;
  status: FinanceHistoryStatus;
  notes: string | null;
  recordedAtUtc: string;
}

const STORAGE_KEY = 'tms.finance.history.v1';

@Injectable({ providedIn: 'root' })
export class FinanceHistoryService {
  private readonly entriesSignal = signal<FinanceHistoryEntry[]>(this.loadFromStorage());

  readonly entries = this.entriesSignal.asReadonly();

  recordClaimDecision(
    claim: FinanceExpenseClaimDetailDto,
    decision: 'Approved' | 'Rejected',
    comments?: string,
  ): void {
    const entry: FinanceHistoryEntry = {
      key: `claim-${claim.expenseClaimId}`,
      expenseClaimId: claim.expenseClaimId,
      reimbursementId: null,
      employeeName: claim.employeeName,
      employeeCode: claim.employeeCode,
      destination: claim.destination,
      amount: claim.totalClaimedAmount,
      status: decision,
      notes: comments?.trim() || null,
      recordedAtUtc: new Date().toISOString(),
    };
    this.upsert(entry);
  }

  recordReimbursement(reimb: {
    reimbursementId: number;
    expenseClaimId: number;
    employeeName: string;
    employeeCode: string;
    destination: string;
    amount: number;
    status: ReimbursementStatus;
    paymentReference?: string | null;
    paidAtUtc?: string | null;
    createdAtUtc?: string;
  }): void {
    const mappedStatus: FinanceHistoryStatus =
      reimb.status === ReimbursementStatus.Paid ? 'Paid' : 'Pending';
    const entry: FinanceHistoryEntry = {
      key: `claim-${reimb.expenseClaimId}`,
      expenseClaimId: reimb.expenseClaimId,
      reimbursementId: reimb.reimbursementId,
      employeeName: reimb.employeeName,
      employeeCode: reimb.employeeCode,
      destination: reimb.destination,
      amount: reimb.amount,
      status: mappedStatus,
      notes: reimb.paymentReference?.trim() || null,
      recordedAtUtc: reimb.paidAtUtc ?? reimb.createdAtUtc ?? new Date().toISOString(),
    };
    this.upsert(entry);
  }

  syncPendingQueue(pending: readonly FinanceReimbursementDto[]): void {
    for (const item of pending) {
      this.recordReimbursement(item);
    }
  }

  private upsert(entry: FinanceHistoryEntry): void {
    this.entriesSignal.update((current) => {
      const next = [entry, ...current.filter((e) => e.key !== entry.key)];
      this.saveToStorage(next);
      return next;
    });
  }

  private loadFromStorage(): FinanceHistoryEntry[] {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw) as unknown;
      return Array.isArray(parsed) ? (parsed as FinanceHistoryEntry[]) : [];
    } catch {
      return [];
    }
  }

  private saveToStorage(entries: FinanceHistoryEntry[]): void {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(entries.slice(0, 200)));
    } catch {
      // Ignore storage quota errors
    }
  }
}
