# Async Job Processing Testing Guide

## Overview

The Async Job Processing feature allows campaign sends to be processed in the background, returning immediately with a job ID. This prevents API timeouts for large campaigns and enables better scalability.

## How It Works

1. **Client sends campaign** → `POST /api/campaigns/:id/send`
2. **API creates job** → Returns `{ jobId, status: "PENDING" }` immediately
3. **Job queued** → Added to processing queue
4. **Background processing** → Job processor executes campaign send
5. **Status tracking** → Progress updated (0-100%)
6. **Completion** → Job marked as COMPLETED with result

## Endpoints

### Send Campaign (Now Async)
**POST** `/api/campaigns/:campaignId/send`

**Request:**
```bash
curl -X POST http://localhost:3456/api/campaigns/CAMPAIGN_ID/send \
  -H "Idempotency-Key: abc123-def456"
```

**Response (Immediate):**
```json
{
  "jobId": "clx789...",
  "status": "PENDING",
  "message": "Campaign send job queued"
}
```

**Note:** This returns immediately! The actual sending happens in the background.

### Get Job Status
**GET** `/api/jobs/:jobId`

**Request:**
```bash
curl http://localhost:3456/api/jobs/JOB_ID
```

**Response:**
```json
{
  "id": "clx789...",
  "campaignId": "clx123...",
  "campaignName": "Summer Sale",
  "status": "PROCESSING",
  "progress": 45,
  "totalContacts": 100,
  "processedContacts": 45,
  "result": null,
  "errorMessage": null,
  "createdAt": "2024-12-19T15:00:00.000Z",
  "startedAt": "2024-12-19T15:00:01.000Z",
  "completedAt": null
}
```

**Job Statuses:**
- `PENDING` - Job created, waiting to be processed
- `PROCESSING` - Currently being processed
- `COMPLETED` - Successfully completed
- `FAILED` - Processing failed

### Get Campaign Jobs
**GET** `/api/campaigns/:campaignId/jobs`

**Request:**
```bash
curl http://localhost:3456/api/campaigns/CAMPAIGN_ID/jobs
```

**Response:**
```json
[
  {
    "id": "clx789...",
    "campaignId": "clx123...",
    "status": "COMPLETED",
    "progress": 100,
    "totalContacts": 100,
    "processedContacts": 100,
    "createdAt": "2024-12-19T15:00:00.000Z",
    "startedAt": "2024-12-19T15:00:01.000Z",
    "completedAt": "2024-12-19T15:00:30.000Z"
  },
  {
    "id": "clx790...",
    "campaignId": "clx123...",
    "status": "PENDING",
    "progress": 0,
    "totalContacts": 50,
    "processedContacts": 0,
    "createdAt": "2024-12-19T15:05:00.000Z",
    "startedAt": null,
    "completedAt": null
  }
]
```

## Testing Scenarios

### 1. Send Campaign (Async)

**Test:**
```bash
# Send campaign
curl -X POST http://localhost:3456/api/campaigns/CAMPAIGN_ID/send

# Response returns immediately with job ID
```

**Expected Behavior:**
- ✅ Returns `202 Accepted` or `200 OK` immediately
- ✅ Response includes `jobId` and `status: "PENDING"`
- ✅ Campaign send happens in background
- ✅ No timeout even for large campaigns

### 2. Check Job Status

**Test:**
```bash
# Get job status
curl http://localhost:3456/api/jobs/JOB_ID
```

**Expected Behavior:**
- ✅ Returns current job status
- ✅ Shows progress (0-100%)
- ✅ Shows processedContacts / totalContacts
- ✅ When complete, includes result with delivery summary

### 3. Poll Job Status

**Test:**
```bash
# Poll job status until complete
while true; do
  STATUS=$(curl -s http://localhost:3456/api/jobs/JOB_ID | jq -r '.status')
  echo "Status: $STATUS"
  if [ "$STATUS" = "COMPLETED" ] || [ "$STATUS" = "FAILED" ]; then
    break
  fi
  sleep 2
done
```

**Expected Behavior:**
- ✅ Status progresses: PENDING → PROCESSING → COMPLETED
- ✅ Progress increases: 0% → 50% → 100%
- ✅ processedContacts increases as contacts are processed

### 4. Get Completed Job Result

**Test:**
```bash
# Get job status after completion
curl http://localhost:3456/api/jobs/JOB_ID | jq '.result'
```

**Expected Response:**
```json
{
  "campaignId": "clx123...",
  "campaignName": "Summer Sale",
  "total": 100,
  "sent": 93,
  "failed": 7,
  "deliveries": [...]
}
```

### 5. Multiple Concurrent Jobs

**Test:**
```bash
# Send multiple campaigns simultaneously
curl -X POST http://localhost:3456/api/campaigns/CAMPAIGN_ID_1/send &
curl -X POST http://localhost:3456/api/campaigns/CAMPAIGN_ID_2/send &
curl -X POST http://localhost:3456/api/campaigns/CAMPAIGN_ID_3/send &
wait
```

**Expected Behavior:**
- ✅ All requests return immediately
- ✅ Jobs are queued and processed sequentially
- ✅ Each job has unique jobId
- ✅ All jobs complete successfully

### 6. Idempotency with Jobs

**Test:**
```bash
# Send with idempotency key
curl -X POST http://localhost:3456/api/campaigns/CAMPAIGN_ID/send \
  -H "Idempotency-Key: test-key-123"

# Send again with same key
curl -X POST http://localhost:3456/api/campaigns/CAMPAIGN_ID/send \
  -H "Idempotency-Key: test-key-123"
```

**Expected Behavior:**
- ✅ First request creates new job
- ✅ Second request returns existing job (if still PENDING/PROCESSING)
- ✅ Prevents duplicate sends

### 7. Failed Job

**Test:**
```bash
# Send campaign with invalid campaign ID (will fail)
curl -X POST http://localhost:3456/api/campaigns/invalid-id/send

# Check job status
curl http://localhost:3456/api/jobs/JOB_ID
```

**Expected Response:**
```json
{
  "status": "FAILED",
  "errorMessage": "Campaign not found",
  "completedAt": "2024-12-19T15:00:05.000Z"
}
```

## Frontend Integration

### Polling Job Status

```typescript
async function pollJobStatus(jobId: string): Promise<JobStatus> {
  const maxAttempts = 60; // 2 minutes max
  let attempts = 0;

  while (attempts < maxAttempts) {
    const response = await fetch(`/api/jobs/${jobId}`);
    const job = await response.json();

    if (job.status === "COMPLETED" || job.status === "FAILED") {
      return job;
    }

    await new Promise((resolve) => setTimeout(resolve, 2000)); // Wait 2 seconds
    attempts++;
  }

  throw new Error("Job polling timeout");
}
```

### Display Progress

```typescript
function JobProgress({ jobId }: { jobId: string }) {
  const [job, setJob] = useState<JobStatus | null>(null);

  useEffect(() => {
    const interval = setInterval(async () => {
      const response = await fetch(`/api/jobs/${jobId}`);
      const data = await response.json();
      setJob(data);

      if (data.status === "COMPLETED" || data.status === "FAILED") {
        clearInterval(interval);
      }
    }, 2000);

    return () => clearInterval(interval);
  }, [jobId]);

  if (!job) return <div>Loading...</div>;

  return (
    <div>
      <div>Status: {job.status}</div>
      <div>Progress: {job.progress}%</div>
      <div>
        Processed: {job.processedContacts} / {job.totalContacts}
      </div>
      {job.status === "COMPLETED" && (
        <div>Result: {JSON.stringify(job.result)}</div>
      )}
    </div>
  );
}
```

## Benefits

1. **No Timeouts** - Large campaigns don't block API requests
2. **Better UX** - Immediate feedback with progress tracking
3. **Scalability** - Can process multiple campaigns concurrently
4. **Reliability** - Jobs can be retried if they fail
5. **Monitoring** - Track job history and performance

## Architecture Notes

**Current Implementation:**
- In-memory job queue (simple, works for MVP)
- Sequential processing (one job at a time)
- Progress tracking via database updates

**Production Recommendations:**
- Use BullMQ with Redis for distributed job processing
- Multiple worker processes for parallel processing
- Job retry logic with exponential backoff
- Dead letter queue for failed jobs
- Job priority queues
- Scheduled jobs (cron-like)

## Troubleshooting

### Job Stuck in PENDING
- Check if job processor is running
- Verify job queue is processing jobs
- Check server logs for errors

### Job Stuck in PROCESSING
- May indicate server crash during processing
- Check server logs
- May need manual intervention to mark as FAILED

### Progress Not Updating
- Progress updates happen after each contact
- For large campaigns, updates may be infrequent
- Check `processedContacts` field for more granular tracking

