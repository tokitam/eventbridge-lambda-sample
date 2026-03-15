#!/usr/bin/env node
import "source-map-support/register";
import * as cdk from "aws-cdk-lib";
import { EventbridgeLambdaStack } from "../lib/eventbridge-lambda-stack";

const app = new cdk.App();

new EventbridgeLambdaStack(app, "EventbridgeLambdaStack", {
  env: {
    account: process.env.CDK_DEFAULT_ACCOUNT,
    region: "ap-northeast-1",
  },
  description: "EventBridge + Lambda weather fetcher sample",
});
