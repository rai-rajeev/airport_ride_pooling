function validate(schema) {
  return (req, res, next) => {
    const errors = [];

    for (const [field, rules] of Object.entries(schema)) {
      const value = req.body[field];

      if (rules.required && (value === undefined || value === null || value === "")) {
        errors.push(`${field} is required`);
        continue;
      }

      if (value === undefined) continue;

      if (rules.type === "number" && typeof value !== "number") {
        errors.push(`${field} must be a number`);
      }

      if (rules.type === "string" && typeof value !== "string") {
        errors.push(`${field} must be a string`);
      }

      if (rules.min !== undefined && value < rules.min) {
        errors.push(`${field} must be >= ${rules.min}`);
      }

      if (rules.max !== undefined && value > rules.max) {
        errors.push(`${field} must be <= ${rules.max}`);
      }
    }

    if (errors.length > 0) {
      return res.status(400).json({ error: "Validation failed", details: errors });
    }

    next();
  };
}

const passengerSchema = {
  name: { required: true, type: "string" },
  phone: { required: true, type: "string" },
  pickupLat: { required: true, type: "number", min: -90, max: 90 },
  pickupLng: { required: true, type: "number", min: -180, max: 180 },
  dropLat: { required: true, type: "number", min: -90, max: 90 },
  dropLng: { required: true, type: "number", min: -180, max: 180 },
  luggage: { type: "number", min: 0, max: 10 },
  maxDetourKm: { type: "number", min: 1, max: 20 },
};

module.exports = { validate, passengerSchema };