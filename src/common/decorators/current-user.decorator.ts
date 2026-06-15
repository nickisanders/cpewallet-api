import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { GqlExecutionContext } from '@nestjs/graphql';
import { PrivyVerifiedClaims } from '../strategies/privy.strategy';

export const CurrentUser = createParamDecorator(
  (data: unknown, ctx: ExecutionContext): PrivyVerifiedClaims | undefined => {
    // Handle GraphQL context
    const gqlContext = GqlExecutionContext.create(ctx);
    const request =
      gqlContext.getContext().req || ctx.switchToHttp().getRequest();

    return request.user as PrivyVerifiedClaims;
  },
);
