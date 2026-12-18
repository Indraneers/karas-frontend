export interface CustomerDto {
  id: string;
  name: string;
  note: string;
  address: string;
  contact: string;
  /** cents still owed on held sales; only from the customer endpoints */
  owed?: number;
}