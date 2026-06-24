# Project Analytics Dashboard

Full-stack MVP for Excel-based project analytics dashboards.

The application accepts `.xlsx` uploads, stores the raw file in S3, processes it with Pandas, writes cleaned Parquet plus dashboard-ready JSON summaries back to S3, and serves authenticated dashboards through React.

## Stack

- Frontend: React, Vite, Tailwind CSS, Axios, Recharts
- Backend: FastAPI, Pandas, Boto3, OpenPyXL, PyArrow
- Storage: AWS S3 only
- Auth: JWT with users loaded from `APP_USERS_JSON`

## Repository Layout

```text
backend/
  app/
    routes/
    auth.py
    config.py
    processing.py
    reporting.py
    s3_store.py
frontend/
  src/
    components/
    context/
    pages/
    services/
```

## S3 Layout

```text
s3://project-analytics-dashboard/
  raw/uploads/{user_id}/{upload_id}/input.xlsx
  processed/{user_id}/{upload_id}/cleaned_data.parquet
  processed/{user_id}/{upload_id}/project_summary.json
  processed/{user_id}/{upload_id}/resource_summary.json
  processed/{user_id}/{upload_id}/account_summary.json
  processed/{user_id}/{upload_id}/monthly_summary.json
  processed/{user_id}/{upload_id}/quarterly_summary.json
  processed/{user_id}/{upload_id}/kpi_summary.json
  processed/{user_id}/{upload_id}/filter_options.json
  metadata/{user_id}/uploads.json
```

## Local Backend

```bash
cd backend
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
uvicorn app.main:app --reload
```

On Windows PowerShell:

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
Copy-Item .env.example .env
uvicorn app.main:app --reload
```

Default local login from `.env.example`:

```text
admin@example.com / admin123
```

For production, replace `JWT_SECRET_KEY` and use hashed passwords in `APP_USERS_JSON`.

## Local Frontend

```bash
cd frontend
npm install
cp .env.example .env
npm run dev
```

The frontend expects the API at `VITE_API_URL`, defaulting to `http://localhost:8000`.

## Required Excel Columns

- `Project`
- `Resource`
- `Account`
- `Date`
- `Month`
- `Effort Hours`
- `Cost`
- `Billing Amount`
- `Status`

The backend validates columns before generating summaries and returns missing-column details to the UI.

## API Endpoints

- `POST /auth/login`
- `POST /upload`
- `GET /uploads`
- `GET /dashboard/{upload_id}/kpis`
- `GET /dashboard/{upload_id}/project-summary`
- `GET /dashboard/{upload_id}/resource-summary`
- `GET /dashboard/{upload_id}/account-summary`
- `GET /dashboard/{upload_id}/monthly-summary`
- `GET /dashboard/{upload_id}/quarterly-summary`
- `GET /dashboard/{upload_id}/filtered-data`
- `GET /dashboard/{upload_id}/filter-options`
- `GET /reports/{upload_id}/export-excel`
- `GET /reports/{upload_id}/export-pdf`
- `GET /reports/{upload_id}/export-csv`

## Environment Variables

```text
AWS_ACCESS_KEY_ID
AWS_SECRET_ACCESS_KEY
AWS_SESSION_TOKEN
AWS_REGION
S3_BUCKET_NAME
JWT_SECRET_KEY
ENVIRONMENT
CORS_ORIGINS
MONTHLY_CAPACITY_HOURS
APP_USERS_JSON
```

Use an IAM role instead of static AWS keys when deploying on AWS infrastructure.

## IAM Policy

Limit the backend role to the app bucket:

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Action": [
        "s3:GetObject",
        "s3:PutObject",
        "s3:DeleteObject"
      ],
      "Resource": "arn:aws:s3:::project-analytics-dashboard/*"
    },
    {
      "Effect": "Allow",
      "Action": "s3:ListBucket",
      "Resource": "arn:aws:s3:::project-analytics-dashboard"
    }
  ]
}
```

## Deployment

### Backend on EC2

1. Create an EC2 instance with an IAM role using the S3 policy above.
2. Install Python 3.11+, clone the repository, and install `backend/requirements.txt`.
3. Create `/etc/project-analytics.env` with the environment variables.
4. Run Uvicorn behind Nginx or Caddy:

```bash
uvicorn app.main:app --host 0.0.0.0 --port 8000
```

### Backend on ECS

1. Build a container image from `backend/`.
2. Attach an ECS task role with the S3 policy.
3. Configure environment variables in the task definition.
4. Expose the service through an Application Load Balancer.

### Backend on Lambda

1. Add a Lambda adapter such as Mangum.
2. Package native dependencies for the Lambda runtime, especially Pandas and PyArrow.
3. Attach the S3 policy to the Lambda execution role.
4. Put API Gateway in front of the Lambda function.

### Backend on Elastic Beanstalk

1. Create a Python platform environment.
2. Deploy the backend source with `requirements.txt`.
3. Set environment properties in Elastic Beanstalk.
4. Attach an instance profile with the S3 policy.

### Frontend on S3 and CloudFront

```bash
cd frontend
npm run build
aws s3 sync dist/ s3://your-frontend-bucket --delete
```

Configure CloudFront with:

- Origin: frontend S3 bucket
- Default root object: `index.html`
- SPA fallback: return `index.html` for 403 or 404
- API URL: set `VITE_API_URL` before `npm run build`

### Frontend on Vercel

1. Import the repository in Vercel.
2. Set the root directory to `frontend`.
3. Set `VITE_API_URL` to the deployed backend URL.
4. Use `npm run build` and output directory `dist`.

## Notes

- S3 is the only datastore in this MVP.
- AWS credentials never go to the frontend.
- Every dashboard and report endpoint checks the JWT user before reading S3 keys.
- Parquet is used for filtered analytics and exports; JSON summaries are used for fast dashboard reads.
