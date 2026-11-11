// Lets a Yup schema use the shared field rules: .test("gstin", "Invalid GSTIN", yupField("gstin"))
// Empty values pass (whether a field is required is each form's decision), and the
// message names the expected format and gives an example.
import { validate } from "./fieldRules";

export const yupField = (kind: string) =>
  function check(value: any, context: any) {
    const message = validate(kind, value);
    return message ? context.createError({ message }) : true;
  };
