import { Injectable, ExecutionContext, CanActivate } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { GqlExecutionContext } from '@nestjs/graphql';
import { Request } from 'express';
import { IS_PUBLIC_KEY } from '../decorators/public.decorator';
import { PrivyStrategy } from '../strategies/privy.strategy';

@Injectable()
export class AuthPrivyGuard implements CanActivate {
  constructor(
    private readonly privyStrategy: PrivyStrategy,
    private readonly reflector: Reflector,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (isPublic) {
      return true;
    }

    const request = this.getRequest(context);

    // Use the strategy to validate the token
    const verifiedClaims = await this.privyStrategy.validate(request);

    // Attach verified claims to request for use in controllers/resolvers
    request.user = verifiedClaims;

    return true;
  }

  private getRequest(context: ExecutionContext): Request {
    // Handle GraphQL context
    const ctx = GqlExecutionContext.create(context);
    const gqlReq = ctx.getContext().req;
    if (gqlReq) {
      return gqlReq as Request;
    }
    return context.switchToHttp().getRequest();
  }
}
