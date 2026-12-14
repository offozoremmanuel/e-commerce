"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.validate = void 0;
const validate = (schema, target = 'body') => (req, res, next) => {
    const { error, value } = schema.validate(req[target], {
        abortEarly: false,
        stripUnknown: true,
        convert: true,
    });
    if (error) {
        res.status(400).json({
            error: 'Validation failed',
            details: error.details.map((d) => ({
                field: d.path.join('.'),
                message: d.message,
            })),
        });
        return;
    }
    if (target === 'body') {
        req.body = value;
    }
    next();
};
exports.validate = validate;
