export type RequestHistoryRecord = {
  at: Date;
  quotationCode: string | null;
  from: string | null;
  to: string;
  changedByUserId: number | null;
  reason: string | null;
};

export abstract class RequestHistoryReader {
  abstract ofRequest(requestId: number): Promise<RequestHistoryRecord[]>;
}
