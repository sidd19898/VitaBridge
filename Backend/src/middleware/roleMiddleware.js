// Technology: Express Role-Based Access Control (RBAC) Middleware
export function requireRole(...allowedRoles) {
  return (req, res, next) => {
    const userRoles = req.user?.roles || [];
    const hasAccess = allowedRoles.some((role) => userRoles.includes(role));

    if (!hasAccess) {
      res.status(403);
      return next(new Error("Forbidden: insufficient role permissions."));
    }

    next();
  };
}
