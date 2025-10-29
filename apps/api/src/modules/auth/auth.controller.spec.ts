import { Test, TestingModule } from '@nestjs/testing';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';

describe('AuthController', () => {
  let controller: AuthController;
  let service: {
    register: jest.Mock;
    login: jest.Mock;
    refresh: jest.Mock;
    logout: jest.Mock;
    logoutAll: jest.Mock;
  };

  beforeEach(async () => {
    service = {
      register: jest.fn(),
      login: jest.fn(),
      refresh: jest.fn(),
      logout: jest.fn(),
      logoutAll: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [AuthController],
      providers: [{ provide: AuthService, useValue: service }],
    }).compile();

    controller = module.get<AuthController>(AuthController);
  });

  describe('register', () => {
    it('should call AuthService.register and wrap with ResponseBuilder.success', async () => {
      const dto = { email: 'u@example.com', password: 'Passw0rd!', name: 'User' } as any;
      const tokens = {
        accessToken: 'access',
        refreshToken: 'refresh',
        user: { id: '1', email: dto.email, name: dto.name, tier: 'FREE' },
      };
      service.register.mockResolvedValue(tokens);

      const res = await controller.register(dto, 'UA-1', '1.2.3.4');
      expect(service.register).toHaveBeenCalledWith(dto, 'UA-1', '1.2.3.4');
      expect(res.success).toBe(true);
      expect(res.data).toEqual(tokens);
      expect(res.meta.timestamp).toEqual(expect.any(String));
    });
  });

  describe('login', () => {
    it('should call AuthService.login and return success envelope', async () => {
      const dto = { email: 'u@example.com', password: 'Passw0rd!' } as any;
      const payload = {
        accessToken: 'a',
        refreshToken: 'r',
        user: { id: '1', email: dto.email, name: 'User', tier: 'FREE' },
      };
      service.login.mockResolvedValue(payload);

      const res = await controller.login(dto, 'UA-2', '2.2.2.2');
      expect(service.login).toHaveBeenCalledWith(dto, 'UA-2', '2.2.2.2');
      expect(res.success).toBe(true);
      expect(res.data).toEqual(payload);
    });
  });

  describe('refresh', () => {
    it('should call AuthService.refresh and return new tokens', async () => {
      const dto = { refreshToken: 'old' } as any;
      const tokens = { accessToken: 'newA', refreshToken: 'newR' };
      service.refresh.mockResolvedValue(tokens);

      const res = await controller.refresh(dto, 'UA-3', '3.3.3.3');
      expect(service.refresh).toHaveBeenCalledWith('old', 'UA-3', '3.3.3.3');
      expect(res.success).toBe(true);
      expect(res.data).toEqual(tokens);
    });
  });

  describe('logout', () => {
    it('should call AuthService.logout and return success with null data', async () => {
      service.logout.mockResolvedValue(undefined);
      const res = await controller.logout({ refreshToken: 'rt' } as any);
      expect(service.logout).toHaveBeenCalledWith('rt');
      expect(res.success).toBe(true);
      expect(res.data).toBeNull();
    });
  });

  describe('logoutAll', () => {
    it('should call AuthService.logoutAll with user id and return success', async () => {
      service.logoutAll.mockResolvedValue(undefined);
      const res = await controller.logoutAll({ id: 123n } as any);
      expect(service.logoutAll).toHaveBeenCalledWith(123n);
      expect(res.success).toBe(true);
      expect(res.data).toBeNull();
    });
  });
});