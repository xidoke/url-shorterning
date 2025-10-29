import { Test, TestingModule } from '@nestjs/testing';
import { UsersController } from './users.controller';
import { UsersService } from './users.service';

describe('UsersController', () => {
  let controller: UsersController;
  let service: { findById: jest.Mock };

  beforeEach(async () => {
    service = { findById: jest.fn() };
    const module: TestingModule = await Test.createTestingModule({
      controllers: [UsersController],
      providers: [{ provide: UsersService, useValue: service }],
    }).compile();

    controller = module.get<UsersController>(UsersController);
  });

  describe('getProfile', () => {
    it('should fetch current user via service and wrap with ResponseBuilder.success', async () => {
      const user = { id: '12345', email: 'u@example.com', name: 'User', tier: 'FREE', createdAt: '2024-01-01T00:00:00.000Z', updatedAt: '2024-01-01T00:00:00.000Z' };
      service.findById.mockResolvedValue(user);

      const res = await controller.getProfile({ id: '12345' } as any);
      expect(service.findById).toHaveBeenCalledWith(12345n);
      expect(res.success).toBe(true);
      expect(res.data).toEqual(user);
      expect(res.meta.timestamp).toEqual(expect.any(String));
    });
  });
});