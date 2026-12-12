import {Storage} from '@google-cloud/storage';
export class Conflict extends Error {constructor(){super('Private settings changed. Refresh and retry.');this.code=412;this.status=409;}}
export class GcsStore {
 constructor(bucket,prefix){this.bucket=new Storage({projectId:process.env.GCS_PROJECT_ID,keyFilename:process.env.GCS_KEY_FILE}).bucket(bucket);this.prefix=prefix;}
 name(key){return this.prefix+'/'+key+'.json';}
 async load(key){for(let attempt=0;attempt<5;attempt++){let metadata;try{[metadata]=await this.bucket.file(this.name(key)).getMetadata();}catch(error){if(error.code===404)return{generation:'0',value:null};throw error;}const generation=metadata.generation;if(!/^[0-9]+$/.test(String(generation||'')))throw Error('Private storage did not return an object generation.');try{const[body]=await this.bucket.file(this.name(key),{generation}).download();return{generation:String(generation),value:JSON.parse(body.toString())};}catch(error){if([404,412].includes(error.code))continue;throw error;}}throw Error('Private storage changed during every read.');}
 async save(key,value,generation){try{await this.bucket.file(this.name(key)).save(JSON.stringify(value),{resumable:false,contentType:'application/json',metadata:{cacheControl:'no-store'},preconditionOpts:{ifGenerationMatch:generation}});}catch(error){if(error.code===412)throw new Conflict();throw error;}return{value};}
}
