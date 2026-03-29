import { google } from "googleapis";
import fs from "fs/promises";
import path from "path";
import { authenticate } from "@google-cloud/local-auth";

const SCOPES = ["https://www.googleapis.com/auth/gmail.readonly"];
const TOKEN_PATH = path.join(process.cwd(), "token.json");
const CREDENTIALS_PATH = path.join(process.cwd(), "credentials.json");

interface SyncOptions {
  fullSync?: boolean;
  daysToLookBack?: number;
}

/**
 * GMAIL SYNC SERVICE:
 * This service is responsible for handling the logic related to syncing emails from Gmail for a user.
 * It uses the Google APIs Node.js client library to interact with the Gmail API.
 */
class EmailService {
  private async getAuthClient(): Promise<any> {
    try {
      const tokenData = await fs.readFile(TOKEN_PATH, "utf8");
      const token = JSON.parse(tokenData);
      const { client_id, client_secret, redirect_uris } = token;
      const oAuth2Client = new google.auth.OAuth2(
        client_id,
        client_secret,
        redirect_uris[0],
      );
      oAuth2Client.setCredentials({
        refresh_token: token.refresh_token,
        access_token: token.access_token,
        expiry_date: token.expiry_date,
      });
      return oAuth2Client;
    } catch (err) {
      const authClient = await authenticate({
        keyfilePath: CREDENTIALS_PATH,
        scopes: SCOPES,
      });
      const credentials = authClient.credentials;
      const credFile = await fs.readFile(CREDENTIALS_PATH, "utf8");
      const { web, installed } = JSON.parse(credFile);
      const clientConfig = web || installed;
      const fullToken = {
        ...credentials,
        client_id: clientConfig.client_id,
        client_secret: clientConfig.client_secret,
        redirect_uris: clientConfig.redirect_uris,
      };
      await fs.writeFile(TOKEN_PATH, JSON.stringify(fullToken, null, 2));
      const oAuth2Client = new google.auth.OAuth2(
        clientConfig.client_id,
        clientConfig.client_secret,
        clientConfig.redirect_uris[0],
      );
      oAuth2Client.setCredentials(credentials);
      return oAuth2Client;
    }
  }

  async syncEmailsForUser(
    userId: string,
    options: SyncOptions = {},
  ): Promise<any> {
    const auth = await this.getAuthClient();
    const gmail = google.gmail({ version: "v1", auth });

    let query = "";
    if (!options.fullSync && options.daysToLookBack) {
      const date = new Date();
      date.setDate(date.getDate() - options.daysToLookBack);
      query = `after:${date.toISOString().split("T")[0]}`;
    }

    let pageToken: string | undefined = undefined;
    let allMessages: { id: string }[] = [];
    do {
      const res: any = await gmail.users.messages.list({
        userId: "me",
        maxResults: 100,
        pageToken,
        q: query,
      });
      allMessages.push(...(res.data.messages || []));
      pageToken = res.data.nextPageToken ?? undefined;
    } while (pageToken);

    return {
      userId,
      syncedAt: new Date(),
      totalEmails: allMessages.length,
      messageIds: allMessages.map((m) => m.id),
    };
  }
}

export default new EmailService();
