import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";

export const API = "http://localhost:3000/api/v1";

export const baseHandlers = [
  http.get(`${API}/auth/me`, () =>
    HttpResponse.json(
      { error: { code: "UNAUTHORIZED", message: "Authentication required" } },
      { status: 401 },
    ),
  ),
  http.get(`${API}/auth/registration`, () =>
    HttpResponse.json({ mode: "invite" }),
  ),
  http.get(`${API}/circles`, () => HttpResponse.json({ items: [] })),
  http.get(`${API}/events/home`, () =>
    HttpResponse.json({ live: [], today: [], thisWeek: [] }),
  ),
];

export const server = setupServer(...baseHandlers);
