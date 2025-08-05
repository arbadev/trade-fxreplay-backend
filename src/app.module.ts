import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { TradeOrderModule } from './trade-order.module';

@Module({
  imports: [TradeOrderModule],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
