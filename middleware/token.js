
import fetch from "node-fetch";
import D365Token from "../model/D365Token.js";

export const getAccessToken = async () => {
  const now = Math.floor(Date.now() / 1000);
  let tokenDoc = await D365Token.findOne();

  if(tokenDoc && tokenDoc.expires_on > now + 60){
    return tokenDoc.access_token;
  }

  const response = await fetch(`https://login.microsoftonline.com/${process.env.tenant_id}/oauth2/token`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_id: process.env.client_id,
      client_secret: process.env.client_secret,
      resource: process.env.D365_URL,
      grant_type: process.env.grant_type,
    }).toString()
  });

  const data = await response.json();

  if(!data.access_token || !data.expires_on){
    throw new Error('Failed to obtain access token');
  }

  const tokenToSave = {
    access_token: data.access_token,
    token_type: data.token_type,
    resource: data.resource,
    expires_on: parseInt(data.expires_on),
  };

  await D365Token.findOneAndUpdate({}, tokenToSave, { upsert: true });
  console.log("New D365 token obtained and saved.", tokenToSave);
  
  return tokenToSave.access_token;

}



// export const getAccessToken = async () => {

//   const token = await fetch(`https://login.microsoftonline.com/${process.env.tenant_id}/oauth2/token`, {
//     method: 'POST',
//     headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
//     body: new URLSearchParams({
//       client_id: process.env.client_id,
//       client_secret: process.env.client_secret,
//       resource: `${process.env.D365_URL}`,
//       grant_type: process.env.grant_type,
      
//     }).toString()
//   });

//   const tokenData = await token.json();
//   console.log(tokenData);
//   return tokenData.access_token;

// };