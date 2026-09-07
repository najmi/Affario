import { BadRequestException } from '@nestjs/common';
import { PilotOpsService } from '../src/pilot-ops/pilot-ops.service';

const lead = {
  id: 'lead-1', suggestedStoreName: 'متجر تجريبي', status: 'new', requestCount: 1,
  priority: null, categoryId: 'category', cityId: 'city', areaId: 'area', address: 'Tripoli',
  phone: '0912345678', whatsapp: '0923456789', contactPersonName: 'مدير الفرع', branchCount: 2,
  instagramUrl: null, facebookUrl: null, googleMapsUrl: null, publicNote: null,
  createdAt: new Date(), updatedAt: new Date(),
};

function createService() {
  const prisma = {
    storeRequest: { findMany: jest.fn().mockResolvedValue([lead]), update: jest.fn().mockImplementation(async ({ data }) => ({ ...lead, status: data.status })) },
    storeRequestSubmission: { findMany: jest.fn().mockResolvedValue([{ storeRequestId: 'lead-1', source: 'user_app_guest', submitterName: 'مقدم', submitterPhone: '0934567890', notes: 'ملاحظة', createdAt: new Date() }]) },
    pilotOfferSubmission: { findMany: jest.fn().mockResolvedValue([{ id: 'offer-1', offerTitle: 'عرض', contactPhone: null, whatsapp: null, status: 'pending_review', createdAt: new Date(), internalNotes: null }]) },
    storeRequestNote: {
      create: jest.fn().mockResolvedValue({}),
      findMany: jest.fn().mockResolvedValue([{ storeRequestId: 'lead-1', note: 'ملاحظة داخلية', noteType: 'internal', createdAt: new Date() }]),
    },
  };
  const auditLogs = { recordAdminAction: jest.fn().mockResolvedValue(undefined) };
  return { prisma, auditLogs, service: new PilotOpsService(prisma as never, {} as never, auditLogs as never, {} as never) };
}

describe('PilotOpsService merchant leads', () => {
  it('returns admin-only lead details and latest submitter context without affecting offers', async () => {
    const { service } = createService();
    const result = await service.listSubmissions();
    expect(result).toEqual(expect.arrayContaining([expect.objectContaining({ type: 'store', storeName: 'متجر تجريبي', contactPersonName: 'مدير الفرع', branchCount: 2, internalNotes: 'ملاحظة داخلية', latestSubmission: expect.objectContaining({ submitterName: 'مقدم', submitterPhone: '0934567890' }) }), expect.objectContaining({ type: 'offer', id: 'offer-1', status: 'pending_review' })]));
  });

  it.each(['contacted', 'interested', 'onboarded', 'not_interested'])('updates a lead to %s and audits only its status', async (status) => {
    const { prisma, auditLogs, service } = createService();
    await service.updateSubmission('store', 'lead-1', { status }, 'admin-1');
    expect(prisma.storeRequest.update).toHaveBeenCalledWith(expect.objectContaining({ data: expect.objectContaining({ status }) }));
    expect(auditLogs.recordAdminAction).toHaveBeenCalledWith(expect.objectContaining({ newValue: { status } }));
  });

  it('rejects older moderation statuses for merchant lead updates', async () => {
    const { service } = createService();
    await expect(service.updateSubmission('store', 'lead-1', { status: 'approved' }, 'admin-1')).rejects.toBeInstanceOf(BadRequestException);
  });
});
