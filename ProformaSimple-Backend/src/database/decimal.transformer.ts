export const decimalTransformer = {
  to: (value: number | null | undefined) =>
    value === undefined || value === null ? null : Number(value),
  from: (value: string | number | null | undefined) =>
    value === undefined || value === null ? null : Number(value),
};
