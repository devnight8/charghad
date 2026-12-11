import { Module } from '@nestjs/common';
import { AccountController } from './account.controller';
import { ContactController } from './contact.controller';

@Module({
  controllers: [AccountController, ContactController],
})
export class AccountModule {}
