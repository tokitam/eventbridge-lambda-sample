import * as cdk from "aws-cdk-lib";
import * as s3 from "aws-cdk-lib/aws-s3";
import * as lambda from "aws-cdk-lib/aws-lambda";
import * as iam from "aws-cdk-lib/aws-iam";
import * as events from "aws-cdk-lib/aws-events";
import * as targets from "aws-cdk-lib/aws-events-targets";
import { Construct } from "constructs";
import * as path from "path";

const BUCKET_NAME = "tokita-test-eventbridge-20260315";
const WEATHER_API_URL =
  "https://www.jma.go.jp/bosai/common/const/area.json";

export class EventbridgeLambdaStack extends cdk.Stack {
  constructor(scope: Construct, id: string, props?: cdk.StackProps) {
    super(scope, id, props);

    // ---------------------------------------------------------------
    // S3 バケット
    // ---------------------------------------------------------------
    const weatherBucket = new s3.Bucket(this, "WeatherBucket", {
      bucketName: BUCKET_NAME,
      blockPublicAccess: s3.BlockPublicAccess.BLOCK_ALL,
      versioned: false,
      removalPolicy: cdk.RemovalPolicy.RETAIN, // 誤削除防止
    });

    // ---------------------------------------------------------------
    // Lambda 実行ロール
    // ---------------------------------------------------------------
    const lambdaRole = new iam.Role(this, "WeatherFetcherRole", {
      roleName: "weather-fetcher-role",
      assumedBy: new iam.ServicePrincipal("lambda.amazonaws.com"),
      managedPolicies: [
        iam.ManagedPolicy.fromAwsManagedPolicyName(
          "service-role/AWSLambdaBasicExecutionRole"
        ),
      ],
    });

    // S3 書き込み権限 (weather/ プレフィックス以下のみ)
    lambdaRole.addToPolicy(
      new iam.PolicyStatement({
        sid: "AllowS3PutWeather",
        effect: iam.Effect.ALLOW,
        actions: ["s3:PutObject"],
        resources: [`${weatherBucket.bucketArn}/weather/*`],
      })
    );

    // ---------------------------------------------------------------
    // Lambda 関数
    // ---------------------------------------------------------------
    const weatherFetcher = new lambda.Function(this, "WeatherFetcher", {
      functionName: "weather-fetcher",
      runtime: lambda.Runtime.PYTHON_3_12,
      handler: "lambda_function.lambda_handler",
      // Lambda コードは ../lambda/ ディレクトリを参照
      // (実装時に lambda_function.py を配置すること)
      code: lambda.Code.fromAsset(path.join(__dirname, "../../lambda")),
      role: lambdaRole,
      timeout: cdk.Duration.seconds(30),
      memorySize: 128,
      environment: {
        S3_BUCKET_NAME: BUCKET_NAME,
        WEATHER_API_URL: WEATHER_API_URL,
      },
      description: "気象庁 area.json を取得して S3 に保存する Lambda 関数",
    });

    // ---------------------------------------------------------------
    // EventBridge スケジュールルール (10分毎)
    // ---------------------------------------------------------------
    const scheduleRule = new events.Rule(this, "WeatherFetcherSchedule", {
      ruleName: "weather-fetcher-schedule",
      description: "10分毎に weather-fetcher Lambda を起動するスケジュール",
      schedule: events.Schedule.rate(cdk.Duration.minutes(10)),
      enabled: true,
    });

    // Lambda をターゲットに設定
    scheduleRule.addTarget(new targets.LambdaFunction(weatherFetcher));

    // ---------------------------------------------------------------
    // CloudFormation Outputs
    // ---------------------------------------------------------------
    new cdk.CfnOutput(this, "BucketName", {
      value: weatherBucket.bucketName,
      description: "天気予報データ保存先 S3 バケット名",
    });

    new cdk.CfnOutput(this, "LambdaFunctionName", {
      value: weatherFetcher.functionName,
      description: "Lambda 関数名",
    });

    new cdk.CfnOutput(this, "EventBridgeRuleName", {
      value: scheduleRule.ruleName,
      description: "EventBridge スケジュールルール名",
    });
  }
}
