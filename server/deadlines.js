export const hour = 3600000
export const day = 24 * hour

// Call under the same advisory lock as submissions and cancellations.
export async function settleDeadlines(sql, now) {
  const due = await sql`SELECT x.*, sa.spec::jsonb->>'title' AS title_a,
      sb.spec::jsonb->>'title' AS title_b
    FROM swaps x JOIN studies sa ON sa.id=x.sa JOIN studies sb ON sb.id=x.sb
    WHERE x.status='active' AND (
      x.deadline <= ${now} OR x.cancel_due <= ${now}
      OR (NOT x.reminded AND x.deadline <= ${now + day})
      OR (NOT x.cancel_reminded AND x.cancel_due IS NOT NULL AND LEAST(x.deadline, x.cancel_due) <= ${now + 6 * hour})
    )`
  for (const x of due) {
    const notify = (uid, message) => {
      const title = uid === x.a ? x.title_a : x.title_b
      return sql`INSERT INTO notices(uid,body,created)
        VALUES (${uid},${'“' + title + '” · ' + message},${now})`
    }
    const cancelExpired = x.cancel_due != null && x.cancel_due <= now && x.cancel_due < x.deadline
    if (cancelExpired || x.deadline <= now) {
      const status = cancelExpired ? 'cancelled' : 'expired'
      await sql`UPDATE swaps SET status=${status}, updated=${now}, aa=NULL, ab=NULL,
        cancel_by=NULL, cancel_due=NULL WHERE id=${x.id}`
      // aa belongs to A, who is promoting sa, even though it answers sb.
      const earned = x.aa && !x.ab ? x.a : x.ab && !x.aa ? x.b : null
      if (earned) {
        await sql`UPDATE studies SET
          priority_until=CASE WHEN paused=0 THEN GREATEST(priority_until, ${now}::bigint) + ${day} ELSE priority_until END,
          priority_left=CASE WHEN paused=1 THEN priority_left + ${day} ELSE priority_left END
          WHERE id=${earned === x.a ? x.sa : x.sb}`
      }
      for (const uid of [x.a, x.b]) {
        const reason = cancelExpired
          ? 'Pertukaran dibatalkan otomatis karena permintaan tidak dijawab.'
          : 'Waktu pertukaran habis. Slot dilepas.'
        await notify(uid, reason + (earned ? ' Jawaban terkunci dihapus.' : '') +
          (uid === earned ? ' Risetmu mendapat prioritas 24 jam di Jelajahi.' : ''))
      }
      continue
    }
    if (!x.reminded && x.deadline <= now + day) {
      const message = 'Sisa waktu pertukaran maksimal 24 jam. Kirim jawaban sebelum tenggat.'
      if (!x.aa) await notify(x.a, message)
      if (!x.ab) await notify(x.b, message)
      await sql`UPDATE swaps SET reminded=true WHERE id=${x.id}`
    }
    if (!x.cancel_reminded && x.cancel_due != null && Math.min(x.cancel_due, x.deadline) <= now + 6 * hour) {
      await notify(x.cancel_by === x.a ? x.b : x.a,
        'Tanggapi pembatalan dalam waktu maksimal 6 jam sebelum pertukaran ditutup otomatis.')
      await sql`UPDATE swaps SET cancel_reminded=true WHERE id=${x.id}`
    }
  }
}
