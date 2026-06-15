import { Resolver, Query, Mutation, Args } from '@nestjs/graphql';
import { UserService } from '../services/user.service';
import { User } from '../entities/user.entity';
import { CurrentUser } from 'src/common/decorators/current-user.decorator';
import { Public } from 'src/common/decorators/public.decorator';
import { PrivyVerifiedClaims } from 'src/common/strategies/privy.strategy';
import { UpdateUserDto } from '../dto/updateUser.dto';

@Resolver(() => User)
export class UserResolver {
  constructor(private readonly userService: UserService) {}

  @Query()
  async users() {
    return this.userService.findAll();
  }

  @Query()
  async user(@CurrentUser() user: PrivyVerifiedClaims) {
    return this.userService.findByPrivyId(user.userId);
  }

  @Mutation()
  async updateUser(
    @Args('input') input: UpdateUserDto,
    @CurrentUser() user: PrivyVerifiedClaims,
  ) {
    return this.userService.update(input, user.userId);
  }

  // Public, unauthenticated: returns only whitelisted, non-sensitive fields.
  @Public()
  @Query()
  async publicProfile(@Args('token') token: string) {
    return this.userService.getPublicProfile(token);
  }

  @Query()
  async myProfileSharing(@CurrentUser() user: PrivyVerifiedClaims) {
    return this.userService.getProfileSharing(user.userId);
  }

  @Mutation()
  async setMyProfileSharing(
    @Args('enabled') enabled: boolean,
    @CurrentUser() user: PrivyVerifiedClaims,
  ) {
    return this.userService.setProfileSharing(user.userId, enabled);
  }

  @Mutation()
  async regenerateMyProfileShareToken(
    @CurrentUser() user: PrivyVerifiedClaims,
  ) {
    return this.userService.regenerateShareToken(user.userId);
  }
}
