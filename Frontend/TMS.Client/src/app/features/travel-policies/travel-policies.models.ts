import {
  FlightClass,
  TrainClass,
  TravelPolicyType,
} from '../../shared/models/tms-enums.model';
import { SEEDED_GRADE_OPTIONS } from '../employees/employees.models';

export interface TravelPolicyDto {
  id: number;
  name: string;
  policyType: TravelPolicyType;
  numericValue: number | null;
  flightClass: FlightClass | null;
  trainClass: TrainClass | null;
  description: string;
  gradeId: number | null;
  gradeName: string | null;
  isActive: boolean;
  effectiveFromUtc: string;
  effectiveToUtc: string | null;
}

export interface TravelPolicyUpsertPayload {
  name: string;
  policyType: TravelPolicyType;
  numericValue: number | null;
  flightClass: FlightClass | null;
  trainClass: TrainClass | null;
  description: string;
  gradeId: number | null;
  effectiveFromUtc: string;
  effectiveToUtc: string | null;
}

export interface UpdateTravelPolicyStatusPayload {
  isActive: boolean;
}

export function formatPolicyGrade(gradeId: number | null, gradeName: string | null): string {
  if (gradeId === null) {
    return 'All Grades';
  }
  if (gradeName && gradeName.trim().length > 0) {
    return gradeName;
  }
  return SEEDED_GRADE_OPTIONS.find((g) => g.id === gradeId)?.label ?? `Grade ${gradeId}`;
}
