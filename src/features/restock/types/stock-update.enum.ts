export enum StockUpdate {
  SALE = "SALE",
  RESTOCK = "RESTOCK",
  DEDUCT = "DEDUCT",
  LOST = "LOST",
  /** The quantity is what is on the shelf; the server works out the rest. */
  COUNT = "COUNT"
}