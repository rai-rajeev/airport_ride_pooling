class RateLimiter {
  constructor({ windowMs = 1000, maxRequests = 100 } = {}) {
    this.windowMs = windowMs;
    this.maxRequests = maxRequests;
    this.requests = new Map();

    setInterval(() => this._cleanup(), windowMs * 2);
  }

  _cleanup() {
    const now = Date.now();
    for (const [key, data] of this.requests) {
      if (now - data.windowStart > this.windowMs * 2) {
        this.requests.delete(key);
      }
    }
  }

  middleware() {
    return (req, res, next) => {
      const key = req.ip || "unknown";
      const now = Date.now();
      let data = this.requests.get(key);

      if (!data || now - data.windowStart > this.windowMs) {
        data = { windowStart: now, count: 0 };
        this.requests.set(key, data);
      }

      data.count++;

      res.setHeader("X-RateLimit-Limit", this.maxRequests);
      res.setHeader("X-RateLimit-Remaining", Math.max(0, this.maxRequests - data.count));

      if (data.count > this.maxRequests) {
        return res.status(429).json({
          error: "Too many requests",
          retryAfter: Math.ceil((data.windowStart + this.windowMs - now) / 1000),
        });
      }

      next();
    };
  }
}

module.exports = RateLimiter;