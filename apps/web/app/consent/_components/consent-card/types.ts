export interface ConsentCardProps {
  /** The connector asking for access. */
  clientName: string;
  /** What it asks for, as the scope names in the authorization request. */
  scopes: string[];
}
