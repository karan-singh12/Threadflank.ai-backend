import { IsString, IsNotEmpty, MaxLength } from 'class-validator';

export class SendFriendRequestDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  // Username or email
  identifier: string;
}
