export interface TravelActivityDto {
  id: number;
  travelRequestId: number;
  title: string;
  description: string | null;
  location: string;
  startDateTime: string;
  endDateTime: string;
  createdAtUtc: string;
  expenseItemId: number | null;
}

export interface TravelActivityUpsertPayload {
  title: string;
  description: string | null;
  location: string;
  startDateTime: string;
  endDateTime: string;
}
