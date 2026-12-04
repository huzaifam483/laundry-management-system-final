// Validates req.body against a Zod schema and returns a clear 400 message.
function validate(schema) {
  return (req, res, next) => {
    const result = schema.safeParse(req.body);

    if (!result.success) {
      const message = result.error.issues.map((i) => i.message).join(", ");
      return res.status(400).json({ message });
    }

    req.body = result.data; // cleaned, trimmed values
    next();
  };
}

module.exports = validate;
