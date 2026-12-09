# Putting Biashara24 online with Supabase and Render

The database runs on **Supabase** (PostgreSQL). The API and the web app run on **Render**.
The file `render.yaml` in this repository tells Render how to build both, so most of the work is
clicking through two websites. It takes about 30 minutes.

| Part | Where | Render name |
| --- | --- | --- |
| Database | Supabase | – |
| API (FastAPI, Docker) | Render web service | `biashara24-api` |
| Web app (React) | Render static site | `biashara24` |

**Never paste passwords or keys into chat, email or the code.** They go only into the Render boxes named below.

## What it costs

- **Render API service:** the Blueprint uses the paid `starter` plan (0.5 CPU, 512 MB), listed at $7 a month on
  [render.com/pricing](https://render.com/pricing). The free plan sleeps after 15 minutes without visitors and
  takes about a minute to wake up ([render.com/docs/free](https://render.com/docs/free)), which a till cannot wait for.
  To try it for free first, change `plan: starter` to `plan: free` in `render.yaml`.
- **Render static site (web app):** the pricing page lists no fee for static sites.
- **Supabase:** the free plan works to start. A free project is paused when it gets too little database
  activity for a week ([Supabase docs](https://supabase.com/docs/guides/platform/free-project-pausing));
  a working restaurant keeps it active. A paused project is resumed from the Supabase dashboard.

## 1. Create the database on Supabase

1. Sign up at [supabase.com](https://supabase.com) and create a **New project**.
   - **Name:** `biashara24`.
   - **Database password:** click **Generate a password** and save it in a password manager now.
     Supabase does not show it again.
   - **Region:** **Central EU (Frankfurt)**, the same city as the Render services (shorter trips between them).
   - If you see **Automatically expose new tables**, untick it. The app does not use Supabase's Data API.
2. When the project is ready, turn the Data API off: open **Integrations > Data API** (or search the dashboard
   for "Data API") and switch **Enable Data API** off. The app talks to the database directly, so nothing else
   needs it. (The app also removes Supabase's public roles from its tables every time it starts, as a second lock.)
3. Click **Connect** at the top of the project page and pick **Session pooler**. Copy the address. It looks like:
   ```
   postgresql://postgres.abcdefghij:[YOUR-PASSWORD]@aws-0-eu-central-1.pooler.supabase.com:5432/postgres
   ```
   Replace `[YOUR-PASSWORD]` (brackets too) with the database password. If the password has `@ : / ? # & %`
   or a space in it, it must be percent-encoded; it is easier to reset it to a password made only of letters and digits
   (Connect dialog > **Reset database password**).
   Keep this full address for step 2. Use the **Session pooler**, not "Direct connection": Render cannot reach
   Supabase's direct address ([Render's guide](https://render.com/articles/how-to-connect-a-render-service-to-supabase-postgres)).

## 2. Create both services on Render

1. Sign up at [render.com](https://render.com) with GitHub, and allow Render to see the
   `majidtech25/Biashara24` repository. Add a payment card under **Billing** if you keep the paid plan.
2. In the Render dashboard click **New > Blueprint**, then **Connect** next to `Biashara24`, branch `main`.
3. Render lists the two services from `render.yaml` and asks for these values:
   | Box | What to paste |
   | --- | --- |
   | `DATABASE_URL` | The Supabase Session pooler address from step 1, with the password in it |
   | `DIRECTOR_EMAIL` | The owner's email, used to sign in as Director |
   | `DIRECTOR_PASSWORD` | The owner's password, at least 12 characters |

   `SECRET_KEY` and `MPESA_CALLBACK_TOKEN` are made by Render automatically.
4. Click **Deploy Blueprint**. The first build takes a few minutes. On its first start the API:
   creates all tables, loads the Kaffe 007 menu (292 items), and creates the Director account.
   You can watch this under `biashara24-api` > **Logs**: look for `Director account ... created`.

## 3. Check the two addresses

Render gives each service an address ending in `.onrender.com`, shown at the top of its page. The Blueprint
expects these:

- API: `https://biashara24-api.onrender.com`
- Web app: `https://biashara24.onrender.com`

If Render gave a different address (for example `biashara24-api-x7k2.onrender.com` because the name was taken):

- On `biashara24` (web app) > **Environment**, set `VITE_API_URL` to the API's real address, save, then
  **Manual Deploy > Deploy latest commit** (the web app reads this value only when it is built).
- On `biashara24-api` > **Environment**, set `ALLOWED_ORIGINS` to the web app's real address and save.

Then check:

1. Open `https://<API address>/ready`. It should show `"status":"ready"`.
2. Open the web app address, choose **Director** and sign in with `DIRECTOR_EMAIL` and `DIRECTOR_PASSWORD`.
3. On `biashara24-api` > **Environment**, **delete `DIRECTOR_PASSWORD`** now that the account exists.
   (Leaving it does not change the password, but there is no reason to keep it there.)

## 4. Set up the business

As in `DEPLOYMENT.md` step 5: the Director adds the branches and creates a **manager** for each branch.
Each manager adds their staff (waiters with a till PIN, cashiers, store and car wash managers) and switches
menu items off for their branch on the **Menu** page. Every branch starts with the whole menu.

## 5. Optional settings

All of these go on `biashara24-api` > **Environment** > **Add Environment Variable**. Saving restarts the API.

**M-Pesa Paybill and QR code.** The system never prompts the customer to pay; the bill shows the Paybill,
the account number and a QR code, the customer pays by themselves, and the cashier confirms the payment.
How it works is explained in `DEPLOYMENT.md` step 7a.

| Variable | Value |
| --- | --- |
| `MPESA_SHORTCODE` | The business Paybill number. Enough on its own to print the Paybill on bills |
| `MPESA_BUSINESS_NAME` | Name shown when the QR code is scanned |
| `MPESA_CONSUMER_KEY`, `MPESA_CONSUMER_SECRET` | From the business's live app on [developer.safaricom.co.ke](https://developer.safaricom.co.ke) |
| `MPESA_ENVIRONMENT` | `production` for the live Paybill, `sandbox` for Safaricom's test system |
| `MPESA_CALLBACK_URL` | The API address, e.g. `https://biashara24-api.onrender.com` |

With the keys set, register the payment addresses with Safaricom once: open `biashara24-api` > **Shell** and run
```
python -c "from app.services import mpesa; print(mpesa.register_urls())"
```

**Error alerts.** Create a project at [sentry.io](https://sentry.io) and set `SENTRY_DSN` to its DSN.

**Uptime alerts.** Point an uptime monitor (for example UptimeRobot) at `https://<API address>/ready`.

**Kitchen printers.** In each branch's `print_agent.ini`, the server address is the API address
(see `print-agent/README.md`).

## 6. Your own domain (later)

1. On `biashara24` > **Settings > Custom Domains**, add e.g. `pos.yourbusiness.co.ke` and add the DNS record Render shows.
2. Optionally do the same on `biashara24-api` with e.g. `api.yourbusiness.co.ke`.
3. Update `ALLOWED_ORIGINS` (API) to the new web address, `VITE_API_URL` (web app, then Manual Deploy) and
   `MPESA_CALLBACK_URL` to the new API address. Several web addresses can be listed in `ALLOWED_ORIGINS`,
   separated by commas.

## Updates and the database

- Every change merged into `main` is deployed by Render automatically. The API upgrades the database by itself
  when it starts, and never loads the menu again once it has items (managers' changes are kept).
- To load menu changes from the file later, open `biashara24-api` > **Shell** and run
  `python -m app.ops import-menu` (add `--update-prices` or `--remove-others` as described in `DEPLOYMENT.md`).
- Backups: the Docker backup container from `DEPLOYMENT.md` is not used here. See **Database > Backups** in
  Supabase for what your plan includes. For an extra copy you control, run
  `pg_dump "<Session pooler address>" -Fc -f biashara-$(date +%F).dump` from any computer with PostgreSQL tools.

## If something goes wrong

| What you see | Likely cause |
| --- | --- |
| API log: `Network is unreachable` or a long wait connecting | `DATABASE_URL` is the Direct connection. Use the Session pooler address |
| API log: `password authentication failed` | Wrong password in `DATABASE_URL`, or it has special characters (see step 1.3) |
| Sign-in page says it cannot reach the server | `VITE_API_URL` on the web app is wrong, or it was changed without a Manual Deploy |
| Browser console shows a CORS error | `ALLOWED_ORIGINS` on the API does not match the web app's address exactly |
| `/ready` shows `not_ready` | Check the API logs; the database is unreachable or still upgrading |
