import { Module } from "@nestjs/common";
import { RunnerController } from "./runner.controller";
import { RunnerService } from "./runner.service";
import { CollectionRunnerController } from "./collection-runner.controller";
import { CollectionRunnerService } from "./collection-runner.service";

@Module({
  controllers: [RunnerController, CollectionRunnerController],
  providers: [RunnerService, CollectionRunnerService],
  exports: [RunnerService, CollectionRunnerService],
})
export class RunnerModule {}
