import { PrismaClient } from '@prisma/client';
import Anthropic from '@anthropic-ai/sdk';

const prisma = new PrismaClient();
const anthropic = new Anthropic();

export async function generateWeeklyContent(
  tenant_id: string,
  week_number: number,
  theme: string,
  goal: string
) {
  try {
    const prompt = `
    Generate a complete 7-day content batch for Fortis Invicta with the following:
    
    Week: ${week_number}
    Theme: ${theme}
    Goal: ${goal}
    
    Return JSON with this structure:
    {
      "overview": { day, pillar, video_topic, cta },
      "captions": { day, whatsapp, facebook, linkedin },
      "scripts": { day, hook, body, cta },
      "hashtags": ["tag1", "tag2"],
      "image_prompts": { day, prompt }
    }
    `;
    
    const message = await anthropic.messages.create({
      model: "claude-3-5-sonnet",
      max_tokens: 4096,
      messages: [
        {
          role: "user",
          content: prompt
        }
      ]
    });
    
    const content = message.content[0];
    if (content.type !== 'text') {
      throw new Error('Unexpected response type');
    }
    
    // Parse JSON from response
    const jsonMatch = content.text.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      throw new Error('No JSON found in response');
    }
    
    const generatedContent = JSON.parse(jsonMatch[0]);
    
    return generatedContent;
  } catch (error) {
    console.error('Error generating content:', error);
    throw error;
  }
}

export async function generateImagePrompts(
  content: string,
  day: number,
  pillar: string
) {
  try {
    const prompt = `
    Generate 3 detailed image prompts for Day ${day} (${pillar} pillar) of a social media campaign.
    
    Content: ${content}
    
    Return JSON with this structure:
    {
      "prompts": [
        { "type": "quote_card", "description": "..." },
        { "type": "metric_card", "description": "..." },
        { "type": "cta_card", "description": "..." }
      ]
    }
    `;
    
    const message = await anthropic.messages.create({
      model: "claude-3-5-sonnet",
      max_tokens: 1024,
      messages: [
        {
          role: "user",
          content: prompt
        }
      ]
    });
    
    const responseText = message.content[0];
    if (responseText.type !== 'text') {
      throw new Error('Unexpected response type');
    }
    
    const jsonMatch = responseText.text.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      throw new Error('No JSON found in response');
    }
    
    return JSON.parse(jsonMatch[0]);
  } catch (error) {
    console.error('Error generating image prompts:', error);
    throw error;
  }
}

export async function generateAutoReplies(
  dms: Array<{ platform: string; message: string }>,
  tenant_id: string
) {
  try {
    const dmContext = dms.map(dm => `${dm.platform}: ${dm.message}`).join('\n');
    
    const prompt = `
    You are a helpful customer service bot for Fortis Invicta.
    Generate professional, helpful auto-replies for these incoming DMs:
    
    ${dmContext}
    
    Return JSON with this structure:
    {
      "replies": [
        { "dm_index": 0, "reply": "..." },
        ...
      ]
    }
    `;
    
    const message = await anthropic.messages.create({
      model: "claude-3-5-sonnet",
      max_tokens: 1024,
      messages: [
        {
          role: "user",
          content: prompt
        }
      ]
    });
    
    const responseText = message.content[0];
    if (responseText.type !== 'text') {
      throw new Error('Unexpected response type');
    }
    
    const jsonMatch = responseText.text.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      throw new Error('No JSON found in response');
    }
    
    return JSON.parse(jsonMatch[0]);
  } catch (error) {
    console.error('Error generating auto-replies:', error);
    throw error;
  }
}
