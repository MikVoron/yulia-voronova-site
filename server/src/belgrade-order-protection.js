const { createHmac, randomInt, timingSafeEqual } = require('node:crypto');

function fingerprint(secret, kind, value) {
  return createHmac('sha256', secret).update(`belgrade-checkout:${kind}:${value}`).digest('hex');
}

// Called in a short transaction after the request ID has been locked and existing orders checked.
async function checkOrderSubmission(client, { secret, requestId, ip, email, verificationCode, forceVerification = false }) {
  await client.query('SELECT pg_advisory_xact_lock(171031, 1)');
  await client.query("DELETE FROM belgrade_order_submissions WHERE created_at <= clock_timestamp() - interval '10 minutes'");

  const emailHash = fingerprint(secret, 'email', email.toLowerCase());
  const { rows: [submission] } = await client.query(`SELECT challenged, email_hash, email_failed, code_hash, failed_attempts
    FROM belgrade_order_submissions WHERE request_id=$1`, [requestId]);
  const hashCode = code => fingerprint(secret, 'code', requestId + ':' + emailHash + ':' + code);
  if (submission) {
    if (submission.email_hash !== emailHash) return { status: 409, error: 'REQUEST_ALREADY_USED' };
    if (forceVerification && !submission.challenged) return { status: 403, error: 'ORDER_VERIFICATION_EXPIRED' };
    if (!submission.code_hash) return null;
    if (submission.email_failed && !verificationCode) return { status: 503, error: 'ORDER_VERIFICATION_UNAVAILABLE' };
    if (submission.failed_attempts >= 5) return { status: 429, error: 'ORDER_RATE_LIMIT' };
    if (!verificationCode) return { status: 403, error: 'ORDER_VERIFICATION_REQUIRED' };
    if (!timingSafeEqual(Buffer.from(hashCode(verificationCode), 'hex'), Buffer.from(submission.code_hash, 'hex'))) {
      await client.query('UPDATE belgrade_order_submissions SET failed_attempts=failed_attempts+1 WHERE request_id=$1', [requestId]);
      return { status: 403, error: 'ORDER_VERIFICATION_INVALID' };
    }
    await client.query('UPDATE belgrade_order_submissions SET code_hash=NULL WHERE request_id=$1', [requestId]);
    return null;
  }
  if (verificationCode) return { status: 403, error: 'ORDER_VERIFICATION_EXPIRED' };

  const ipHash = fingerprint(secret, 'ip', ip);
  const { rows: [recent] } = await client.query(`SELECT count(*)::integer AS total,
    count(*) FILTER (WHERE ip_hash=$1)::integer AS from_ip,
    count(*) FILTER (WHERE challenged)::integer AS emails_sent,
    count(*) FILTER (WHERE challenged AND email_hash=$2)::integer AS to_recipient
    FROM belgrade_order_submissions`, [ipHash, emailHash]);
  if (recent.from_ip >= 6) return { status: 429, error: 'ORDER_RATE_LIMIT' };

  const needsCode = forceVerification || recent.from_ip >= 2 || recent.total >= 8;
  if (needsCode && (recent.to_recipient >= 1 || recent.emails_sent >= 8)) {
    return { status: 429, error: 'ORDER_RATE_LIMIT' };
  }
  const code = needsCode ? String(randomInt(1000000)).padStart(6, '0') : null;
  await client.query(`INSERT INTO belgrade_order_submissions (request_id, ip_hash, email_hash, challenged, code_hash)
    VALUES ($1,$2,$3,$4,$5)`, [requestId, ipHash, emailHash, needsCode, code && hashCode(code)]);
  return code ? { status: 403, error: 'ORDER_VERIFICATION_REQUIRED', code } : null;
}

module.exports = { checkOrderSubmission };
