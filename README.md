# Dawat On Plate · Restaurant Management System

A full-stack restaurant ordering, Kitchen Display System (KDS), and Admin Console web application built with React, Vite, and Express with live cross-tab and multi-device updates via Server-Sent Events (SSE).

## Features

- **Landing Hub (`/`)**: Quick access to Customer Ordering, Kitchen Display, Admin Console, and direct table links (`Table 1`–`Table 14`).
- **Customer Phone Ordering (`/customer?table=1`)**:
  - Browse menu with search, Veg/Non-Veg filters, and category tabs.
  - Place orders with mobile number to receive a live token (`T-XXXX`).
  - Add more dishes anytime to an open table bill, track live kitchen course status, view running GST bill, and request the final bill.
- **Kitchen Display System (`/kitchen`)**:
  - Dark-mode KDS grouped by course (`1. Starters`, `2. Main Course`, `3. Beverages & Desserts`).
  - Live colour-coded elapsed timers, Web Audio chime alerts for new orders, course-ready buttons, and `All ready · Serve & close`.
- **Admin Console (`/admin`)**:
  - **Dashboard**: Date-range filters (`Today`, `Yesterday`, `Last 7 days`, `Last 30 days`, `All time`, `Custom dates`), 6 KPI cards, hourly sales chart (`11a–11p`), top-selling dishes, and payment mode breakdown.
  - **Floor Plan**: Live status across 14 tables (`Available`, `In Kitchen`, `Food Ready`, `Eating`, `Bill Requested`) and walk-in ordering.
  - **Orders & Bills**: Edit order items, transfer tables, apply flat (`₹`) or `%` discounts, settle payments (`UPI`, `Cash`, `Card`), and print GST tax invoices.
  - **Menu Management**: Add, edit, delete dishes and toggle availability (`In Stock` / `Sold Out`).
  - **Expenses**: Track categorized restaurant expenses feeding into profit calculations.
  - **Table QR Codes**: Scannable QR codes for `Table 1`–`Table 14` with PNG download and print-ready tent cards.

## Getting Started

```bash
npm install
npm run build
npm start
```

Open `http://localhost:3001` in your browser.

For development with hot reload (`Vite` on `:5173` + API on `:3001`):

```bash
npm run dev
```
