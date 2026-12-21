// Historical replies from Yulia's verified account retain their attribution.
const PLATFORM_AUTHOR_USER_ID = 'dd0522b3-76f6-45da-a867-bd8e2bb4bff3';

// A reviewer answering inside their own thread addresses the latest other
// participant, including a legacy author reply. Preserve anonymous recipients.
function recentReviewParticipant(reviewAlias, beforeCommentAlias = null) {
  const beforeComment = beforeCommentAlias ? `AND (p.created_at,p.id)<(${beforeCommentAlias}.created_at,${beforeCommentAlias}.id)` : '';
  const beforeLegacy = beforeCommentAlias ? `AND rp.created_at<=${beforeCommentAlias}.created_at` : '';
  return `(SELECT participant.user_id, participant.name FROM (
    SELECT p.user_id, CASE WHEN COALESCE(p.as_author,p.user_id='${PLATFORM_AUTHOR_USER_ID}'::uuid)
      THEN 'Юлия' ELSE NULLIF(trim(pu.display_name),'') END AS name, p.created_at, p.id
    FROM review_comments p JOIN users pu ON pu.id=p.user_id
    WHERE p.review_id=${reviewAlias}.id AND p.user_id<>${reviewAlias}.user_id ${beforeComment}
    UNION ALL
    SELECT rp.admin_id, 'Юлия', rp.created_at, 0 FROM review_replies rp
    WHERE rp.review_id=${reviewAlias}.id AND rp.admin_id IS DISTINCT FROM ${reviewAlias}.user_id ${beforeLegacy}
  ) participant ORDER BY participant.created_at DESC, participant.id DESC LIMIT 1)`;
}

module.exports = { PLATFORM_AUTHOR_USER_ID, recentReviewParticipant };
