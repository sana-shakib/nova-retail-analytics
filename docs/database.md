# طرح پیشنهادی PostgreSQL

فقط برای طراحی نسخه سروری. مبالغ ریال هستند. تخفیف در فروش خالص ثبت می‌شود. در زمان ارسال باید رضایت معتبر باشد و گروه کنترل پیامی دریافت نکند. شناسه مشتری مستعار است. برای گزارش تعداد خریداران از شمارش یکتای گیرندگان استفاده کنید.

```sql
CREATE TABLE campaigns (
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 branch_id bigint NOT NULL, name text NOT NULL, channel text NOT NULL,
 style text NOT NULL, message text NOT NULL, audience text NOT NULL,
 code_or_url text NOT NULL, starts date NOT NULL, ends date NOT NULL,
 CHECK (ends >= starts)
);
CREATE TABLE costs (
 campaign_id bigint REFERENCES campaigns NOT NULL,
 kind text CHECK (kind IN ('delivery','design','influencer','gift','other')),
 amount bigint NOT NULL CHECK (amount >= 0), PRIMARY KEY(campaign_id,kind)
);
CREATE TABLE recipients (
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 campaign_id bigint REFERENCES campaigns NOT NULL, customer_key uuid NOT NULL,
 consent_at timestamptz, revoked_at timestamptz, is_control boolean NOT NULL,
 sent_at timestamptz, delivered_at timestamptz, UNIQUE(campaign_id,customer_key),
 CHECK(sent_at IS NULL OR (NOT is_control AND consent_at IS NOT NULL AND consent_at <= sent_at
 AND (revoked_at IS NULL OR revoked_at > sent_at))),
 CHECK(delivered_at IS NULL OR (sent_at IS NOT NULL AND delivered_at >= sent_at))
);
CREATE TABLE responses (
 recipient_id bigint REFERENCES recipients NOT NULL, occurred_at timestamptz NOT NULL,
 kind text NOT NULL CHECK(kind IN ('click','reply')), PRIMARY KEY(recipient_id,occurred_at,kind)
);
CREATE TABLE sales (
 order_id bigint PRIMARY KEY, recipient_id bigint REFERENCES recipients NOT NULL,
 purchased_at timestamptz NOT NULL, net bigint NOT NULL, gross bigint NOT NULL
);
```
