import { Resolver, Mutation, Args } from '@nestjs/graphql';
import { User } from '../../user/entities/user.entity';
import { AuthService } from '../services/auth.service';
import { SyncUserDto } from '../dto/syncUser.dto';

@Resolver(() => User)
export class AuthResolver {
  constructor(private readonly authService: AuthService) {}

  @Mutation()
  syncUser(@Args('input') input: SyncUserDto): Promise<User> {
    return this.authService.syncUser(input);
  }
}
