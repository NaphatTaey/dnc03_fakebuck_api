export type ErrorDetail = {
  field: string;
  rule: string;
  message: string;
};

export type ErrorBody = {
  code: string;
  message: string;
  details?: ErrorDetail[];
};

export type ErrorResponse = {
  error: ErrorBody;
};
