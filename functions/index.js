import { initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { FieldValue, Timestamp, getFirestore } from 'firebase-admin/firestore';
import { HttpsError, onCall } from 'firebase-functions/v2/https';

initializeApp();

const adminAuth = getAuth();
const adminDb = getFirestore();

function requireAuth(request) {
  if (!request.auth) {
    throw new HttpsError('unauthenticated', 'Authentication is required.');
  }
  return request.auth;
}

function requireRole(request, allowedRoles) {
  const auth = requireAuth(request);
  const role = auth.token?.role;
  if (!allowedRoles.includes(role)) {
    throw new HttpsError(
      'permission-denied',
      `Required role: ${allowedRoles.join(' or ')}.`
    );
  }
  return auth;
}

/**
 * Platform Admin: Creates a coaching institute document.
 */
export const createInstitute = onCall(async (request) => {
  const caller = requireRole(request, ['admin']);
  const name = String(request.data?.name || '').trim();
  const city = String(request.data?.city || '').trim();

  if (name.length < 3) {
    throw new HttpsError(
      'invalid-argument',
      'Institute name must be at least 3 characters.'
    );
  }

  const instituteRef = adminDb.collection('institutes').doc();
  await instituteRef.set({
    id: instituteRef.id,
    name,
    city,
    createdBy: caller.uid,
    createdAt: FieldValue.serverTimestamp(),
  });

  return { instituteId: instituteRef.id, name, city };
});

/**
 * Platform Admin: Assigns the `teacher` role custom claim and links the user
 * strictly to one verified institute.
 */
export const provisionTeacher = onCall(async (request) => {
  requireRole(request, ['admin']);
  const email = String(request.data?.email || '').trim().toLowerCase();
  const instituteId = String(request.data?.instituteId || '').trim();

  if (!email || !instituteId) {
    throw new HttpsError(
      'invalid-argument',
      'Teacher email and instituteId are required.'
    );
  }

  const instituteSnap = await adminDb
    .collection('institutes')
    .doc(instituteId)
    .get();
  if (!instituteSnap.exists) {
    throw new HttpsError('not-found', 'Institute not found.');
  }

  let targetUser;
  try {
    targetUser = await adminAuth.getUserByEmail(email);
  } catch {
    throw new HttpsError(
      'not-found',
      'No Firebase Auth account found for that email. Ask the teacher to register first.'
    );
  }

  await adminAuth.setCustomUserClaims(targetUser.uid, {
    role: 'teacher',
    instituteId,
  });

  await adminDb.collection('users').doc(targetUser.uid).set(
    {
      uid: targetUser.uid,
      email: targetUser.email || email,
      displayName: targetUser.displayName || email.split('@')[0],
      role: 'teacher',
      instituteId,
      updatedAt: FieldValue.serverTimestamp(),
    },
    { merge: true }
  );

  await adminDb
    .collection('institutes')
    .doc(instituteId)
    .collection('teachers')
    .doc(targetUser.uid)
    .set({
      uid: targetUser.uid,
      email: targetUser.email || email,
      displayName: targetUser.displayName || email.split('@')[0],
      assignedAt: FieldValue.serverTimestamp(),
    });

  return {
    uid: targetUser.uid,
    email: targetUser.email || email,
    instituteId,
  };
});

/**
 * Platform Admin: Creates a batch inside an institute and syncs explicit
 * `teacherStudentAccess/{teacherUid}_{studentUid}` records used by Security Rules.
 */
export const upsertBatch = onCall(async (request) => {
  requireRole(request, ['admin']);

  const instituteId = String(request.data?.instituteId || '').trim();
  const batchId = String(request.data?.batchId || '').trim();
  const name = String(request.data?.name || '').trim();
  const examType = request.data?.examType === 'NEET' ? 'NEET' : 'JEE';
  const teacherUids = Array.isArray(request.data?.teacherUids)
    ? [...new Set(request.data.teacherUids.map((id) => String(id).trim()).filter(Boolean))]
    : [];
  const studentEmails = Array.isArray(request.data?.studentEmails)
    ? [...new Set(request.data.studentEmails.map((e) => String(e).trim().toLowerCase()).filter(Boolean))]
    : [];

  if (!instituteId || name.length < 2) {
    throw new HttpsError(
      'invalid-argument',
      'instituteId and batch name are required.'
    );
  }

  const instituteRef = adminDb.collection('institutes').doc(instituteId);
  const instituteSnap = await instituteRef.get();
  if (!instituteSnap.exists) {
    throw new HttpsError('not-found', 'Institute not found.');
  }

  // Verify every teacher belongs to this institute
  for (const teacherUid of teacherUids) {
    const teacherSnap = await instituteRef
      .collection('teachers')
      .doc(teacherUid)
      .get();
    if (!teacherSnap.exists) {
      throw new HttpsError(
        'failed-precondition',
        `Teacher ${teacherUid} is not assigned to this institute.`
      );
    }
  }

  // Resolve student UIDs from emails
  const studentUids = [];
  for (const email of studentEmails) {
    try {
      const userRecord = await adminAuth.getUserByEmail(email);
      studentUids.push(userRecord.uid);
    } catch {
      throw new HttpsError(
        'not-found',
        `Student account not found for email: ${email}`
      );
    }
  }

  const batchRef = batchId
    ? instituteRef.collection('batches').doc(batchId)
    : instituteRef.collection('batches').doc();

  await batchRef.set(
    {
      id: batchRef.id,
      instituteId,
      name,
      examType,
      teacherUids,
      studentUids,
      updatedAt: FieldValue.serverTimestamp(),
    },
    { merge: true }
  );

  // Sync student batch membership & teacherStudentAccess lookup docs
  const writeBatch = adminDb.batch();

  for (const studentUid of studentUids) {
    writeBatch.set(
      adminDb.collection('students').doc(studentUid),
      {
        instituteId,
        batchIds: FieldValue.arrayUnion(batchRef.id),
        updatedAt: FieldValue.serverTimestamp(),
      },
      { merge: true }
    );

    writeBatch.set(
      adminDb.collection('users').doc(studentUid),
      {
        instituteId,
        batchIds: FieldValue.arrayUnion(batchRef.id),
        updatedAt: FieldValue.serverTimestamp(),
      },
      { merge: true }
    );

    for (const teacherUid of teacherUids) {
      const accessId = `${teacherUid}_${studentUid}`;
      writeBatch.set(adminDb.collection('teacherStudentAccess').doc(accessId), {
        teacherUid,
        studentUid,
        instituteId,
        batchId: batchRef.id,
        updatedAt: FieldValue.serverTimestamp(),
      });
    }
  }

  await writeBatch.commit();

  return {
    batchId: batchRef.id,
    instituteId,
    teacherCount: teacherUids.length,
    studentCount: studentUids.length,
  };
});

/**
 * Parent: Redeems a student-generated single-use invite code and creates
 * a verified `parentLinks/{studentUid}_{parentUid}` record.
 */
export const redeemParentInvite = onCall(async (request) => {
  const caller = requireAuth(request);
  const callerUserSnap = await adminDb.collection('users').doc(caller.uid).get();
  const callerRole = caller.token?.role || callerUserSnap.data()?.role;

  if (callerRole !== 'parent') {
    throw new HttpsError(
      'permission-denied',
      'Only parent accounts can redeem parent invitation codes.'
    );
  }

  const rawCode = String(request.data?.inviteCode || '')
    .trim()
    .toUpperCase();
  if (!rawCode) {
    throw new HttpsError('invalid-argument', 'Invite code is required.');
  }

  const inviteRef = adminDb.collection('parentInvites').doc(rawCode);

  const result = await adminDb.runTransaction(async (tx) => {
    const inviteSnap = await tx.get(inviteRef);
    if (!inviteSnap.exists) {
      throw new HttpsError('not-found', 'Invalid parent invitation code.');
    }

    const invite = inviteSnap.data();
    if (invite.used) {
      throw new HttpsError(
        'failed-precondition',
        'This invitation code has already been used.'
      );
    }

    const expiresAt = invite.expiresAt;
    if (expiresAt instanceof Timestamp && expiresAt.toMillis() < Date.now()) {
      throw new HttpsError(
        'deadline-exceeded',
        'This invitation code has expired. Ask the student for a new code.'
      );
    }

    const studentUid = invite.studentUid;
    if (!studentUid || studentUid === caller.uid) {
      throw new HttpsError('invalid-argument', 'Invalid invite target student.');
    }

    const linkId = `${studentUid}_${caller.uid}`;
    const linkRef = adminDb.collection('parentLinks').doc(linkId);

    tx.update(inviteRef, {
      used: true,
      redeemedBy: caller.uid,
      redeemedAt: FieldValue.serverTimestamp(),
    });

    tx.set(linkRef, {
      id: linkId,
      studentUid,
      studentName: invite.studentName || 'Student',
      parentUid: caller.uid,
      parentEmail: caller.token?.email || callerUserSnap.data()?.email || '',
      parentName:
        caller.token?.name || callerUserSnap.data()?.displayName || 'Parent',
      active: true,
      createdAt: FieldValue.serverTimestamp(),
    });

    return { studentUid, studentName: invite.studentName || 'Student', linkId };
  });

  return result;
});
