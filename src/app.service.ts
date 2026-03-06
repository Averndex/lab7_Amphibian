import { Injectable } from '@nestjs/common';

@Injectable()
export class AppService {
  getHello(): string {
    return 'Hello World!';
  }
  getInfo(): number {
  let today = new Date();
  let month = today.getMonth();
  let day = today.getDate();

  let months: number[] = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30];

  let daysPassed = 0;
  for (let i = 0; i < month; i++) {
    daysPassed += months[i];
  }

  let daysBeforeNewYear = 365 - (daysPassed + day);

  return daysBeforeNewYear;
  }
}
