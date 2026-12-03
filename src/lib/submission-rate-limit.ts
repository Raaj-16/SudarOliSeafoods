import { prisma } from '@/lib/prisma';

type SubmissionKind = 'bulk' | 'contact';

const windowMs = 10 * 60 * 1000;
const submissionLimit = 3;

export async function isSubmissionRateLimited(kind: SubmissionKind, phone: string) {
  const recentSubmissions = await prisma.storefrontSubmission.count({
    where: {
      kind,
      customerPhone: phone,
      createdAt: { gte: new Date(Date.now() - windowMs) },
    },
  });

  return recentSubmissions >= submissionLimit;
}
